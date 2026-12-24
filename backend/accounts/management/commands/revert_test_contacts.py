from django.core.management.base import BaseCommand
from django.core.cache import cache

from accounts.models import CategoryContact, ChangeSnapshot


DEFAULT_PHONES = {
    'boarding': '+91 98100 22001',
    'engineering': '+91 98100 22002',
    'management': '+91 98100 22003',
}


class Command(BaseCommand):
    help = 'Revert test helpline phone number (+91 8828912891) back to previous snapshot/default numbers.'

    def handle(self, *args, **options):
        reverted = 0
        for c in CategoryContact.objects.all():
            digits = ''.join(ch for ch in (c.phone or '') if ch.isdigit())
            if '8828912891' not in digits:
                continue
            prev_phone = None
            snaps = ChangeSnapshot.objects.filter(entity_type='category_contact', entity_id=str(c.id)).order_by('-created_at')
            for snap in snaps:
                bf = snap.before_state if isinstance(snap.before_state, dict) else {}
                cand = str(bf.get('phone') or '').strip()
                cand_digits = ''.join(ch for ch in cand if ch.isdigit())
                if cand and '8828912891' not in cand_digits:
                    prev_phone = cand
                    break
            target_phone = prev_phone or DEFAULT_PHONES.get(c.category, '+91 98100 22001')
            old = c.phone
            c.phone = target_phone
            c.save(update_fields=['phone', 'updated_at'])
            reverted += 1
            self.stdout.write(f'Reverted {c.category} ({c.id}): {old} -> {target_phone}')

        cache.clear()
        self.stdout.write(self.style.SUCCESS(f'Done. Reverted {reverted} contact(s) and cleared cache.'))
