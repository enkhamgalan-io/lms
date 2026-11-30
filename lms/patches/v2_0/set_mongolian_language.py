import frappe


def execute():
	"""The site is Mongolian: guests and users who have not picked a language see it."""
	if frappe.db.exists("Language", "mn"):
		frappe.db.set_single_value("System Settings", "language", "mn")
