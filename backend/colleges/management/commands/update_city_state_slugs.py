from django.core.cache import cache
from django.core.management.base import BaseCommand
from colleges.models import BoardingSchool, College
from colleges.slug_utils import build_city_state_slug, get_college_route_prefix
from sections.models import SlugRedirect


class Command(BaseCommand):
    help = 'Update College and BoardingSchool slugs to include city & state and record 301 SlugRedirects.'

    def handle(self, *args, **options):
        col_updated = 0
        sch_updated = 0
        redirs = 0

        for col in College.objects.all().order_by('id'):
            old_slug = (col.slug or '').strip()
            base = build_city_state_slug(col.name, col.city or '', col.state or '', fallback='college')
            candidate = base
            idx = 2
            while College.objects.filter(slug=candidate).exclude(pk=col.pk).exists():
                candidate = f'{base[:230]}-{idx}'
                idx += 1

            target_prefix = get_college_route_prefix(col.sections)
            target_path = f'/{target_prefix}/{candidate}'

            if candidate != old_slug:
                col.slug = candidate
                col.save(update_fields=['slug'])
                col_updated += 1
                if old_slug:
                    for old_prefix in ('/college', '/engineering-college', '/management-college'):
                        op = f'{old_prefix}/{old_slug}'
                        if op != target_path:
                            SlugRedirect.objects.update_or_create(
                                old_path=op,
                                defaults={'new_path': target_path, 'status_code': 301, 'is_active': True},
                            )
                            redirs += 1

            # Always ensure legacy /college/<candidate> -> /<stream>-college/<candidate> redirect exists
            SlugRedirect.objects.update_or_create(
                old_path=f'/college/{candidate}',
                defaults={'new_path': target_path, 'status_code': 301, 'is_active': True},
            )

        for sch in BoardingSchool.objects.all().order_by('id'):
            old_slug = (sch.slug or '').strip()
            base = build_city_state_slug(sch.name, sch.city or '', sch.state or '', fallback='boarding-school')
            candidate = base
            idx = 2
            while BoardingSchool.objects.filter(slug=candidate).exclude(pk=sch.pk).exists():
                candidate = f'{base[:230]}-{idx}'
                idx += 1
            if candidate != old_slug:
                sch.slug = candidate
                sch.save(update_fields=['slug'])
                sch_updated += 1
                if old_slug:
                    SlugRedirect.objects.update_or_create(
                        old_path=f'/boarding-school/{old_slug}',
                        defaults={'new_path': f'/boarding-school/{candidate}', 'status_code': 301, 'is_active': True},
                    )
                    redirs += 1

        cache.clear()
        self.stdout.write(
            self.style.SUCCESS(
                f'City+State slug migration done: {col_updated} colleges updated, {sch_updated} schools updated, {redirs} 301 redirects written.'
            )
        )
