import { defineCollection, z } from 'astro:content';
import { glob } from 'astro/loaders';

const mediaPlateSchema = z.object({
	src: z.string().optional(),
	alt: z.string().default(''),
	gradient: z.string().optional(),
	ratio: z.enum(['16/9', '4/3', '1/1', 'square', '3/4', 'golden', 'silver']).default('golden'),
	caption: z.string().optional(),
	label: z.string().optional(),
});

const designBlockSchema = z.discriminatedUnion('layout', [
	z.object({
		layout: z.literal('dominant-pair'),
		dominant: mediaPlateSchema,
		supporting: z.tuple([mediaPlateSchema, mediaPlateSchema]),
		caption: z.string().optional(),
	}),
	z.object({
		layout: z.literal('full-plate'),
		plate: mediaPlateSchema,
	}),
	z.object({
		layout: z.literal('offset-media'),
		plate: mediaPlateSchema,
		heading: z.string().optional(),
		text: z.string(),
		mediaPosition: z.enum(['left', 'right']).default('right'),
	}),
	z.object({
		layout: z.literal('alternating'),
		items: z.array(
			z.object({
				heading: z.string(),
				text: z.string(),
				plate: mediaPlateSchema,
			})
		),
	}),
	z.object({
		layout: z.literal('text'),
		heading: z.string().optional(),
		paragraphs: z.array(z.string()),
	}),
]);

const showcaseEntrySchema = z.object({
	type: z.enum([
		'guided-demo',
		'interactive-demo',
		'responsive-preview',
		'static',
		'video',
		'comparison',
		'composition-experiment',
	]),
	title: z.string(),
	description: z.string().optional(),
	caption: z.string().optional(),
	demoLabel: z.string().optional(),
	isPlaceholder: z.boolean().default(false),
	placeholderNotice: z.string().optional(),
	externalUrl: z.string().optional(),
	externalLabel: z.string().optional(),
	steps: z
		.array(
			z.object({
				id: z.string(),
				tab: z.string(),
				promptLabel: z.string().optional(),
				prompt: z.string(),
				codeLabel: z.string().optional(),
				codeLines: z.array(z.string()).optional(),
				hint: z.string().optional(),
				response: z.string().optional(),
			})
		)
		.optional(),
	plate: mediaPlateSchema.optional(),
	gallery: z.array(mediaPlateSchema).optional(),
	before: mediaPlateSchema.optional(),
	after: mediaPlateSchema.optional(),
	videoSrc: z.string().optional(),
	videoPoster: z.string().optional(),
});

const work = defineCollection({
	loader: glob({ pattern: '**/*.mdx', base: './src/content/work' }),
	schema: z.object({
		published: z.boolean().default(true),
		collection: z.enum(['featured', 'practice']).default('practice'),
		template: z.enum(['editorial', 'legacy']).default('legacy'),
		title: z.string(),
		japaneseTitle: z.string(),
		subtitle: z.string(),
		category: z.string().optional(),
		statement: z.string().optional(),
		tagline: z.string(),
		summary: z.string().optional(),
		client: z.string(),
		projectType: z.string().optional(),
		status: z.string().optional(),
		year: z.string(),
		roles: z.array(z.string()),
		deliverables: z.array(z.string()),
		heroImage: z.string(),
		heroImageAlt: z.string(),
		heroGradient: z.string().optional(),
		heroCaption: z.string().optional(),
		order: z.number().default(1),
		accentColor: z.string().optional(),
		liveUrl: z.string().optional(),
		liveLabel: z.string().optional(),
		githubUrl: z.string().optional(),
		githubLabel: z.string().optional(),
		metadata: z
			.array(
				z.object({
					label: z.string(),
					value: z.string(),
				})
			)
			.optional(),
		overview: z
			.object({
				marker: z.string().default('01 / Project Overview'),
				japaneseLabel: z.string().optional(),
				title: z.string(),
				paragraphs: z.array(z.string()),
				pullQuote: z.string().optional(),
				quoteAttribution: z.string().optional(),
			})
			.optional(),
		designDevelopment: z
			.object({
				marker: z.string().default('02 / Design & Development'),
				japaneseLabel: z.string().optional(),
				title: z.string(),
				blocks: z.array(designBlockSchema),
				highlights: z
					.array(
						z.object({
							title: z.string(),
							description: z.string(),
						})
					)
					.optional(),
			})
			.optional(),
		showcase: z
			.object({
				marker: z.string().default('03 / Project Showcase'),
				japaneseLabel: z.string().optional(),
				title: z.string(),
				intro: z.string().optional(),
				entries: z.array(showcaseEntrySchema),
			})
			.optional(),
		reflections: z
			.object({
				marker: z.string().default('Reflections'),
				japaneseLabel: z.string().optional(),
				title: z.string(),
				paragraphs: z.array(z.string()),
				outcomes: z.array(z.string()).optional(),
				limitations: z.array(z.string()).optional(),
				futureDirections: z.array(z.string()).optional(),
			})
			.optional(),
		relatedSlugs: z.array(z.string()).optional(),
		closingCopy: z.string().optional(),
		nextProject: z
			.object({
				slug: z.string(),
				title: z.string(),
				tagline: z.string(),
				thumbnail: z.string(),
			})
			.optional(),
		seo: z
			.object({
				title: z.string().optional(),
				description: z.string().optional(),
			})
			.optional(),
	}),
});

export const collections = {
	work,
};
