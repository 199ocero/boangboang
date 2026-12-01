import React from 'react';
import {useCurrentFrame} from 'remotion';

/** Film grain: animated noise at a low level, shared by scenes and cards. */
export const Grain: React.FC<{amount?: number}> = ({amount = 0.08}) => {
	const f = useCurrentFrame();
	return (
		<svg width={1920} height={1080} style={{position: 'absolute', inset: 0, opacity: amount, mixBlendMode: 'screen', pointerEvents: 'none'}}>
			<filter id="grain">
				<feTurbulence type="fractalNoise" baseFrequency={0.85} numOctaves={2} seed={Math.floor(f / 2) % 8} />
			</filter>
			<rect width={1920} height={1080} filter="url(#grain)" />
		</svg>
	);
};
