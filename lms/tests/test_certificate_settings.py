import base64
from unittest.mock import patch

import frappe

from lms.lms.doctype.lms_certificate.lms_certificate import (
	SAMPLE_SCORE,
	get_certificate_details,
	get_certificate_preview,
)
from lms.lms.test_helpers import BaseTestUtils


class TestCertificateSettings(BaseTestUtils):
	"""Settings > Certificate sets the certificate's wording and look, and its editor previews
	unsaved values; only those who can change LMS Settings may preview."""

	def setUp(self):
		super().setUp()
		h = frappe.generate_hash(length=6)
		self.instructor = self._create_user(f"cs-i-{h}@example.com", "Ina", "Instr", ["Course Creator"]).name
		self.member = self._create_user(f"cs-m-{h}@example.com", "Bat", "Dorj", ["LMS Student"]).name
		self.moderator = self._create_user(f"cs-mod-{h}@example.com", "Mo", "Derator", ["Moderator"]).name
		self.course = self._create_course(f"Law {h}", instructor=self.instructor)
		for idx, title in enumerate(("Constitution", "Criminal Code"), start=1):
			chapter = self._create_chapter(f"{title} {h}", self.course.name)
			self._create_chapter_reference(self.course.name, chapter.name, idx=idx)
		self.chapter_titles = [f"Constitution {h}", f"Criminal Code {h}"]

	def certificate(self, **values):
		doc = frappe.new_doc("LMS Certificate")
		doc.update({"member": self.member, "course": self.course.name, "issue_date": "2026-12-03", **values})
		return doc

	def configure(self, **values):
		settings = frappe.get_doc("LMS Settings")
		settings.update(values)
		settings.save()

	def test_without_settings_it_keeps_the_standard_wording(self):
		details = get_certificate_details(self.certificate())
		self.assertEqual(details.intro, "This is to certify that")
		self.assertIn(f"<strong>{self.course.title}</strong>", details.body)
		self.assertIn("including all required assessments", details.body)
		self.assertEqual(
			(details.title, details.score, details.contents, details.signers), ("", None, [], [])
		)

	def test_settings_set_the_wording_signers_and_contents(self):
		self.configure(
			certificate_title="ГЭРЧИЛГЭЭ",
			certificate_text="<script>x</script> {course}, {date}",
			certificate_show_lessons=1,
			certificate_signer_1_name="Saikhan",
			certificate_signer_1_title="Minister",
		)
		details = get_certificate_details(self.certificate())
		self.assertEqual(details.title, "ГЭРЧИЛГЭЭ")
		self.assertNotIn("<script>", details.body)
		self.assertIn(f"<strong>{self.course.title}</strong>,", details.body)
		self.assertEqual(details.contents, self.chapter_titles)
		self.assertEqual([(s["name"], s["title"]) for s in details.signers], [("Saikhan", "Minister")])

	def test_a_batch_certificate_shows_the_final_score(self):
		self._create_evaluator(self.instructor)
		batch = self._create_batch(
			self.course.name,
			instructor=self.instructor,
			title=f"Batch {self.course.name}",
			evaluator=self.instructor,
		).name
		enrollment = self._create_batch_enrollment(self.member, batch)
		frappe.db.set_value("LMS Batch Enrollment", enrollment.name, "final_score", 87.5)
		self.configure(certificate_show_score=1)
		self.assertEqual(get_certificate_details(self.certificate(batch_name=batch)).score, 87.5)

	def test_the_preview_is_the_pdf_of_unsaved_values_and_saves_nothing(self):
		seen = {}

		def get_print(doctype, name, print_format, doc=None, **kwargs):
			seen["details"] = get_certificate_details(doc)
			return b"%PDF-1.4 sample"

		frappe.set_user(self.moderator)
		with patch("frappe.get_print", side_effect=get_print):
			pdf = get_certificate_preview(
				{"certificate_title": "Unsaved heading", "certificate_show_score": 1}
			)
		self.assertEqual(base64.b64decode(pdf), b"%PDF-1.4 sample")
		self.assertEqual((seen["details"].title, seen["details"].score), ("Unsaved heading", SAMPLE_SCORE))
		self.assertFalse(frappe.db.get_single_value("LMS Settings", "certificate_title"))
		self.assertFalse(frappe.flags.certificate_preview)

	def test_the_preview_renders_a_real_pdf(self):
		frappe.set_user(self.moderator)
		self.assertTrue(base64.b64decode(get_certificate_preview({})).startswith(b"%PDF"))

	def test_a_learner_cannot_preview(self):
		frappe.set_user(self.member)
		with self.assertRaises(frappe.PermissionError):
			get_certificate_preview({})
