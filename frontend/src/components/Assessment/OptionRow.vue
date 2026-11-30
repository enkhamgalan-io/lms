<template>
	<label
		class="flex w-full min-w-0 cursor-pointer items-start gap-x-2.5 rounded-6 border border-outline-gray-2 px-3 py-2.5 text-p-base hover:bg-surface-gray-1 focus-within:border-outline-gray-4"
	>
		<!-- One text line tall, so the control sits by the first line of a long or illustrated option. -->
		<span class="flex h-[1lh] shrink-0 items-center"
			><slot name="control"
		/></span>
		<span
			class="min-w-0 flex-1 break-words text-p-base text-ink-gray-8 [&_img]:h-auto [&_img]:max-w-full"
		>
			<slot />
		</span>
		<span v-if="$slots.end" class="flex h-[1lh] shrink-0 items-center gap-1">
			<slot name="end" />
		</span>
	</label>
</template>
