import React from 'react';
import {Composition, Still} from 'remotion';
import zombie from '../../episodes/zombie-outbreak-30-days/episode.json' with {type: 'json'};
import {EpisodeVideo} from './Episode';
import {ShortVideo, shortPlan, type ShortProps} from './Short';
import {ThumbnailView} from './Thumbnail';
import type {Episode} from './schema';
import {FPS, timeline} from './timeline';

// studio defaults only: `boang render` / `boang shorts` / `boang studio` pass the real episode as props
const defaults = {slug: 'zombie-outbreak-30-days', ...zombie} as Record<string, unknown>;

export const Root: React.FC = () => (
	<>
		<Composition
			id="Episode"
			component={EpisodeVideo as React.FC<Record<string, unknown>>}
			width={1920}
			height={1080}
			fps={FPS}
			durationInFrames={1}
			defaultProps={defaults}
			calculateMetadata={({props}) => ({durationInFrames: timeline(props as unknown as Episode).total})}
		/>
		{/* a YouTube Short (episode.json `shorts[short]`): the same scenes, drawn natively at 9:16 */}
		<Composition
			id="Short"
			component={ShortVideo as React.FC<Record<string, unknown>>}
			width={1080}
			height={1920}
			fps={FPS}
			durationInFrames={1}
			defaultProps={{...defaults, short: 0}}
			calculateMetadata={({props}) => ({durationInFrames: shortPlan(props as unknown as ShortProps, (props as ShortProps).short ?? 0).total})}
		/>
		<Still id="Thumbnail" component={ThumbnailView as React.FC<Record<string, unknown>>} width={1920} height={1080} defaultProps={defaults} />
	</>
);
