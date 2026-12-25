from django.test import TestCase
from rest_framework.test import APIClient

from colleges.models import BoardingSchool, College
from colleges.slug_utils import build_city_state_slug, get_college_route_prefix


class AdmissionQuestCityStateUrlTests(TestCase):
    def test_slug_builder_and_route_prefix(self):
        self.assertEqual(
            build_city_state_slug('COEP Technological University', 'Pune', 'Maharashtra'),
            'coep-technological-university-pune-maharashtra',
        )
        # Never duplicate city/state already present in the name
        self.assertEqual(
            build_city_state_slug('Delhi Public School Delhi', 'Delhi', 'Delhi'),
            'delhi-public-school-delhi',
        )
        self.assertEqual(get_college_route_prefix(['engineering']), 'engineering-college')
        self.assertEqual(get_college_route_prefix(['management']), 'management-college')
        self.assertEqual(get_college_route_prefix(['engineering', 'management']), 'engineering-college')

    def test_models_and_sitemap_include_city_state_and_sections(self):
        col = College.objects.create(
            name='Apex Institute of Technology',
            city='Pune',
            state='Maharashtra',
            sections=['engineering'],
            status='published',
        )
        bs = BoardingSchool.objects.create(
            name='Himalayan Residential Academy',
            city='Dehradun',
            state='Uttarakhand',
            status='published',
        )
        self.assertEqual(col.slug, 'apex-institute-of-technology-pune-maharashtra')
        self.assertEqual(bs.slug, 'himalayan-residential-academy-dehradun-uttarakhand')

        client = APIClient()
        res = client.get('/api/sections/sitemap-urls/')
        self.assertEqual(res.status_code, 200)
        cols = [c for c in res.data.get('colleges', []) if c.get('slug') == col.slug]
        self.assertEqual(len(cols), 1)
        self.assertEqual(cols[0].get('sections'), ['engineering'])
