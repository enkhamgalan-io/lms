import { afterEach, describe, expect, it, vi } from 'vitest'
import { flushPromises, mount } from '@vue/test-utils'
import { reactive } from 'vue'

const { resources } = vi.hoisted(() => ({
	resources: {} as Record<string, any>,
}))

vi.mock('frappe-ui', () => ({
	FormControl: {
		props: ['modelValue', 'label', 'type'],
		emits: ['update:modelValue'],
		template: `<input :data-label="label" :value="modelValue" @input="$emit('update:modelValue', $event.target.value)" />`,
	},
	toast: { success: vi.fn(), error: vi.fn() },
	createResource: (opts: any) => {
		const resource = reactive({
			data: null as unknown,
			error: null,
			loading: false,
			submit: vi.fn((params: unknown) => {
				if (opts.url.endsWith('get_certificate_preview'))
					resource.data = btoa('%PDF-1.4')
				return Promise.resolve(params)
			}),
		})
		resources[opts.url] = resource
		if (opts.auto)
			opts.onSuccess?.({
				certificate_title: 'ГЭРЧИЛГЭЭ',
				certificate_show_score: 1,
				allow_guest_access: 1,
			})
		return resource
	},
}))
vi.mock('@/components/Layouts/settings/desktop/SettingsLayout.vue', () => ({
	default: {
		emits: ['save'],
		template: `<div><button data-testid="save" @click="$emit('save')" /><slot /></div>`,
	},
}))
vi.mock('@/components/Controls/ImageUploadField.vue', () => ({
	default: { render: () => null },
}))

import CertificateSettings from '@/components/Settings/CertificateSettings.vue'

const PREVIEW =
	'lms.lms.doctype.lms_certificate.lms_certificate.get_certificate_preview'

const mountPage = () =>
	mount(CertificateSettings, { global: { mocks: { __: globalThis.__ } } })

URL.createObjectURL = vi.fn(() => 'blob:certificate')
URL.revokeObjectURL = vi.fn()

afterEach(() => vi.useRealTimers())

describe('Settings > Certificate', () => {
	it('previews the PDF of unsaved values a moment after they change', async () => {
		vi.useFakeTimers()
		const wrapper = mountPage()
		await wrapper
			.find('[data-label="Certificate Title"]')
			.setValue('Unsaved heading')
		await vi.advanceTimersByTimeAsync(900)

		expect(resources[PREVIEW].submit).toHaveBeenLastCalledWith({
			settings: expect.objectContaining({
				certificate_title: 'Unsaved heading',
				certificate_show_score: 1,
			}),
		})
		await flushPromises()
		expect(wrapper.find('iframe').attributes('src')).toMatch(
			/^blob:certificate#/
		)
	})

	it('saves only the certificate fields', async () => {
		const wrapper = mountPage()
		await wrapper.find('[data-label="Opening Line"]').setValue('Энэхүү')
		await wrapper.find('[data-testid="save"]').trigger('click')

		const { fieldname } =
			resources['frappe.client.set_value'].submit.mock.calls[0][0]
		expect(fieldname.certificate_intro).toBe('Энэхүү')
		expect(fieldname).not.toHaveProperty('allow_guest_access')
	})
})
