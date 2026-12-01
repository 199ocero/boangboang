import React from 'react';
import {AbsoluteFill, interpolate, spring, useCurrentFrame, useVideoConfig} from 'remotion';

const TITLES: Record<string, string> = {
	level_up: 'LEVEL UP', stat: 'STATUS', skill_add: 'SKILL ACQUIRED', item_add: 'ITEM OBTAINED',
	quest_start: 'NEW QUEST', quest_done: 'QUEST COMPLETE', regress: 'REGRESSION',
};

/** Game-system popup, the status window of leveling stories. */
export const SystemWindow: React.FC<{event: {op: string; label: string}}> = ({event}) => {
	const f = useCurrentFrame();
	const {fps} = useVideoConfig();
	const s = spring({frame: f, fps, config: {damping: 12}});
	const out = interpolate(f, [72, 78], [1, 0], {extrapolateLeft: 'clamp', extrapolateRight: 'clamp'});
	return (
		<AbsoluteFill style={{alignItems: 'center', justifyContent: 'flex-start', paddingTop: 110, opacity: out}}>
			<div style={{transform: `scaleY(${s})`, minWidth: 720, padding: '26px 48px', background: 'rgba(12,22,48,0.88)', border: '3px solid #6fd3ff', boxShadow: '0 0 40px rgba(111,211,255,.55), inset 0 0 24px rgba(111,211,255,.25)', color: '#e8f7ff', textAlign: 'center', fontFamily: '"Helvetica Neue", Arial, sans-serif'}}>
				<div style={{font: '700 26px "Helvetica Neue", Arial', letterSpacing: 10, color: '#6fd3ff'}}>[ SYSTEM ]</div>
				<div style={{font: '900 64px "Helvetica Neue", Arial', margin: '8px 0', textShadow: '0 0 18px #6fd3ff'}}>{TITLES[event.op] ?? event.op}</div>
				<div style={{font: '500 36px "Helvetica Neue", Arial'}}>{event.label}</div>
			</div>
		</AbsoluteFill>
	);
};
