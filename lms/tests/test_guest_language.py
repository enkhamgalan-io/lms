from types import SimpleNamespace
from unittest.mock import patch

import frappe
from frappe.tests import UnitTestCase

from lms.lms.user import guests_use_site_language


class TestGuestLanguage(UnitTestCase):
	"""A guest gets the site's language, not their browser's, unless they picked one."""

	def run_hook(self, user="Guest", cookies=None, form_dict=None):
		frappe.local.lang = "en"  # what Frappe took from an English browser
		request = SimpleNamespace(cookies=cookies or {})
		with (
			patch.object(frappe, "session", frappe._dict(user=user), create=True),
			patch.object(frappe.local, "request", request, create=True),
			patch.object(frappe.local, "form_dict", frappe._dict(form_dict or {})),
			patch.object(frappe, "get_system_settings", return_value="mn"),
		):
			guests_use_site_language()
		return frappe.local.lang

	def tearDown(self):
		frappe.local.lang = "en"

	def test_guest_gets_the_site_language(self):
		self.assertEqual(self.run_hook(), "mn")

	def test_logged_in_user_keeps_their_language(self):
		self.assertEqual(self.run_hook(user="Administrator"), "en")

	def test_a_chosen_language_wins(self):
		self.assertEqual(self.run_hook(cookies={"preferred_language": "en"}), "en")
		self.assertEqual(self.run_hook(form_dict={"_lang": "en"}), "en")
