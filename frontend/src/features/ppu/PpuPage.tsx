import React from 'react';
import { Alert, Container } from 'react-bootstrap';
import ButtonLink from '../ButtonLink';
import { hasWebGPU } from '../zgal/ZgalFrame';
import PpuGame, { Game } from './PpuGame';
// The consoles and their games, which ./build-ppu builds into the backend's assets and the
// end-to-end tests check, from this list too
import GAMES_BY_CONSOLE from './games.json';

export const GITHUB_URL = 'https://github.com/zoey-youssef/vk_ppu';

interface Console {
	console: string,
	// Its picture, in pixels
	width: number,
	height: number,
	games: Game[],
}

// Typed here, so that the type check refuses a list that misses a field
export const CONSOLES: Console[] = GAMES_BY_CONSOLE;

function PpuPage() {
	return (
		<Container className="ppu-page">
			<div className="ppu-intro">
				<h2>Vulkan Retro PPU</h2>
				<p>
					The NES draws its frames with a picture processing unit (PPU), which composes the screen
					from 8 x 8 pixel tiles, palettes and sprites held in its own memory. The Genesis and the
					PC Engine have video chips that work in a similar way, with more colors and sprites.
					This project reimplements all three as compute shaders, rendering memory dumped from an
					emulator into an image every frame.
					The games are written in ZGAL, a language I made for declaring shaders, render graphs and
					apps, which compiles them to Vulkan and, for this page, to WebGPU.
				</p>
				<ButtonLink variant="primary" href={GITHUB_URL} className="mb-4">View on GitHub</ButtonLink>
				{!hasWebGPU() && (
					<Alert variant="warning">
						These games need a browser that supports WebGPU, so below is a frame from each.
					</Alert>
				)}
			</div>
			{CONSOLES.map(({ console: name, width, height, games }) => (
				<section key={name} aria-label={name}>
					<h3 className="text-md-center">{name}</h3>
					{/* As many as fit side by side at twice their size, so none drops to a smaller scale,
					    with each row centred */}
					<div className="d-flex flex-wrap justify-content-center column-gap-3">
						{games.map(game => <PpuGame key={game.id} game={game} width={width} height={height} />)}
					</div>
				</section>
			))}
		</Container>
	);
}

export default PpuPage;
