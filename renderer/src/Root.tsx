import React from 'react';
import {Composition} from 'remotion';
import demo from '../../episodes/demo/episode.json' with {type: 'json'};
import {EpisodeVideo} from './Episode';
import type {Episode} from './schema';
import {FPS, timeline} from './timeline';

export const Root: React.FC = () => (
	<Composition
		id="Episode"
		component={EpisodeVideo as React.FC<Record<string, unknown>>}
		width={1920}
		height={1080}
		fps={FPS}
		durationInFrames={1}
		defaultProps={demo as Record<string, unknown>}
		calculateMetadata={({props}) => ({durationInFrames: timeline(props as unknown as Episode).total})}
	/>
);
