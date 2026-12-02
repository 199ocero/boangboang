import React from 'react';
import {useCurrentFrame, useVideoConfig} from 'remotion';

/** Film grain: animated noise at a low level, shared by scenes and cards. */
export const Grain: React.FC<{amount?: number}> = ({amount = 0.08}) => {
	const f = useCurrentFrame();
	const {width, height} = useVideoConfig();
	return (
		<svg width={width} height={height} style={{position: 'absolute', inset: 0, opacity: amount, mixBlendMode: 'screen', pointerEvents: 'none'}}>
			<filter id="grain">
				<feTurbulence type="fractalNoise" baseFrequency={0.85} numOctaves={2} seed={Math.floor(f / 2) % 8} />
			</filter>
			<rect width={width} height={height} filter="url(#grain)" />
		</svg>
	);
};
