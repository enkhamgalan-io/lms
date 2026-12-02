<template>
	<SettingsLayout
		:title="__('Certificate')"
		:description="
			__(
				'What a certificate says and looks like. The preview updates as you type.'
			)
		"
		:unsaved="isDirty"
		:save-label="__('Save')"
		:saving="saveDoc.loading"
		:can-save="isDirty"
		@save="save"
	>
		<div v-if="form" class="flex flex-col gap-6 xl:flex-row">
			<div class="flex w-full shrink-0 flex-col gap-4 xl:w-80">
				<FormControl
					v-model="form.certificate_title"
					:label="__('Certificate Title')"
					:placeholder="__('e.g. CERTIFICATE')"
				/>
				<FormControl
					v-model="form.certificate_intro"
					:label="__('Opening Line')"
					:placeholder="__('This is to certify that')"
				/>
				<FormControl
					v-model="form.certificate_text"
					type="textarea"
					:rows="4"
					:label="__('Certificate Text')"
					:placeholder="
						__(
							'has successfully completed the {course} course including all required assessments on {date}.'
						)
					"
					:description="
						__(
							'{course} and {date} are replaced with the course and the issue date.'
						)
					"
				/>
				<label
					class="flex items-center justify-between gap-2 text-p-sm text-ink-gray-7"
				>
					{{ __('Accent Color') }}
					<input
						v-model="accent"
						type="color"
						class="h-7 w-12 cursor-pointer rounded-4 border border-outline-gray-2"
					/>
				</label>
				<FormControl
					v-model="form.certificate_show_score"
					type="checkbox"
					:label="__('Show Score')"
				/>
				<FormControl
					v-model="form.certificate_show_lessons"
					type="checkbox"
					:label="__('Show Contents')"
				/>
				<ImageUploadField
					:label="__('Certificate Logo')"
					:description="__('Empty uses the brand logo.')"
					:image_url="form.certificate_logo || ''"
					:is_private="false"
					@upload="(url: string) => setField('certificate_logo', url)"
					@remove="() => setField('certificate_logo', null)"
				/>
				<ImageUploadField
					:label="__('Background Image')"
					:image_url="form.certificate_background || ''"
					:is_private="false"
					@upload="(url: string) => setField('certificate_background', url)"
					@remove="() => setField('certificate_background', null)"
				/>
				<div
					v-for="n in [1, 2]"
					:key="n"
					class="flex flex-col gap-2 border-t border-outline-gray-1 pt-4"
				>
					<FormControl
						v-model="form[`certificate_signer_${n}_name`]"
						:label="n === 1 ? __('First Signer') : __('Second Signer')"
					/>
					<FormControl
						v-model="form[`certificate_signer_${n}_title`]"
						:label="
							n === 1
								? __('First Signer\'s Position')
								: __('Second Signer\'s Position')
						"
					/>
					<ImageUploadField
						:label="n === 1 ? __('First Signature') : __('Second Signature')"
						:image_url="form[`certificate_signer_${n}_signature`] || ''"
						:is_private="false"
						@upload="
							(url: string) => setField(`certificate_signer_${n}_signature`, url)
						"
						@remove="() => setField(`certificate_signer_${n}_signature`, null)"
					/>
				</div>
			</div>

			<div class="min-w-0 flex-1">
				<div class="sticky top-0">
					<div class="mb-2 text-p-sm text-ink-gray-6">
						{{ __('Preview with a sample learner') }}
					</div>
					<div
						class="relative w-full overflow-hidden rounded-4 border border-outline-gray-2 bg-surface-white"
						:style="{ aspectRatio: '297 / 210' }"
						:aria-busy="preview.loading"
					>
						<iframe
							v-if="pdfUrl"
							:src="`${pdfUrl}#toolbar=0&navpanes=0&view=Fit`"
							:title="__('Certificate preview')"
							class="absolute inset-0 size-full border-0"
						/>
						<div v-else-if="preview.error" class="p-4 text-p-sm text-ink-red-4">
							{{ __('Could not draw the preview.') }}
						</div>
					</div>
				</div>
			</div>
		</div>
	</SettingsLayout>
</template>
<script setup lang="ts">
import { computed, onBeforeUnmount, ref, watch } from 'vue'
import { createResource, FormControl, toast } from 'frappe-ui'
import { useDebounceFn } from '@vueuse/core'
import SettingsLayout from '@/components/Layouts/settings/desktop/SettingsLayout.vue'
// @ts-expect-error TS7016: untyped SFC
import ImageUploadField from '@/components/Controls/ImageUploadField.vue'

// The LMS Settings fields the certificate template reads (CERTIFICATE_FIELDS in lms_certificate.py).
const CERTIFICATE_FIELDS = [
	'certificate_title',
	'certificate_intro',
	'certificate_text',
	'certificate_accent_color',
	'certificate_logo',
	'certificate_background',
	'certificate_show_score',
	'certificate_show_lessons',
	'certificate_signer_1_name',
	'certificate_signer_1_title',
	'certificate_signer_1_signature',
	'certificate_signer_2_name',
	'certificate_signer_2_title',
	'certificate_signer_2_signature',
] as const

type CertificateForm = Record<string, string | number | null>

const form = ref<CertificateForm | null>(null)
const saved = ref('')

createResource({
	url: 'frappe.client.get',
	params: { doctype: 'LMS Settings', name: 'LMS Settings' },
	auto: true,
	onSuccess(doc: Record<string, string | number | null>) {
		const values = Object.fromEntries(
			CERTIFICATE_FIELDS.map((field) => [field, doc[field] ?? null])
		)
		form.value = values
		saved.value = JSON.stringify(values)
	},
})

const isDirty = computed(
	() => Boolean(form.value) && JSON.stringify(form.value) !== saved.value
)

const setField = (field: string, value: string | null): void => {
	if (form.value) form.value[field] = value
}

// The native picker needs a hex value; empty keeps the template's own colours.
const accent = computed({
	get: () => (form.value?.certificate_accent_color as string) || '#000000',
	set: (value: string) => setField('certificate_accent_color', value),
})

const preview = createResource({
	url: 'lms.lms.doctype.lms_certificate.lms_certificate.get_certificate_preview',
})
const refresh = useDebounceFn(
	() => preview.submit({ settings: form.value }),
	800
)
watch(form, () => form.value && refresh(), { deep: true })

// The preview is the PDF itself, base64; the browser's viewer shows it from a blob.
const pdfUrl = ref('')
watch(
	() => preview.data as string | null,
	(base64) => {
		if (!base64) return
		if (pdfUrl.value) URL.revokeObjectURL(pdfUrl.value)
		const bytes = Uint8Array.from(atob(base64), (c) => c.charCodeAt(0))
		pdfUrl.value = URL.createObjectURL(
			new Blob([bytes], { type: 'application/pdf' })
		)
	}
)
onBeforeUnmount(() => pdfUrl.value && URL.revokeObjectURL(pdfUrl.value))

const saveDoc = createResource({ url: 'frappe.client.set_value' })
const save = (): void => {
	if (!form.value) return
	const sent = { ...form.value }
	saveDoc
		.submit({ doctype: 'LMS Settings', name: 'LMS Settings', fieldname: sent })
		.then(() => {
			saved.value = JSON.stringify(sent)
			toast.success(__('Certificate saved'))
		})
		.catch(() => toast.error(__('Could not save the certificate')))
}
</script>
