import React, { useId, useState } from 'react';
import { Button } from 'react-bootstrap';
import ZgalFrame, { hasWebGPU } from '../zgal/ZgalFrame';

export interface Game {
	// Its name in the PPU's build, and its directory in the backend's assets
	id: string,
	title: string,
	// Whether it shows a still until the visitor plays it, rather than playing as the page opens
	playOnClick: boolean,
	// Whether it flashes fast enough to warn visitors of (WCAG 2.3.1 allows 3 flashes a second over a
	// large area); such a game should wait for a click
	flashes: boolean,
}

export const gamePage = (id: string) => `/assets/ppu/${id}/${id}.zgal.html`;
export const gameScreenshot = (id: string) => `/assets/ppu/${id}/screenshot.png`;

interface Props {
	game: Game,
	// Its console's picture, in pixels
	width: number,
	height: number,
}

// A game in a frame of its page, or a still of it in browsers without WebGPU
function PpuGame({ game, width, height }: Props) {
	const webGPU = hasWebGPU();
	const warningId = useId();
	const [playing, setPlaying] = useState(!game.playOnClick);
	// The frame holds the picture at twice its size, and the game picks the largest whole scale
	// that fits, so its pixels stay square on narrow screens too (but for a screen narrower than the
	// picture, which shrinks it)
	const maxWidth = 2 * width;
	const style: React.CSSProperties = {
		display: 'block',
		width: '100%',
		aspectRatio: `${width} / ${height}`,
		border: 0,
		background: '#000',
	};
	return (
		<div className="mb-4" style={{ width: '100%', maxWidth }}>
			<h4>{game.title}</h4>
			{webGPU && playing
				? <ZgalFrame src={gamePage(game.id)} title={game.title} style={style} scaling="whole-multiples" pictureWidth={width} />
				: <img src={gameScreenshot(game.id)} alt={game.title} className="rounded-3" style={{ ...style, imageRendering: 'pixelated' }} />}
			{webGPU && (game.playOnClick || game.flashes) && (
				<div className="d-flex align-items-center gap-3 mt-2">
					{game.playOnClick && (
						<Button
							aria-label={`${playing ? 'Stop' : 'Play'} ${game.title}`}
							aria-describedby={game.flashes ? warningId : undefined}
							onClick={() => setPlaying(!playing)}
						>
							{playing ? 'Stop' : 'Play'}
						</Button>
					)}
					{game.flashes && <span id={warningId}>Warning: flashes rapidly</span>}
				</div>
			)}
		</div>
	);
}

export default PpuGame;
