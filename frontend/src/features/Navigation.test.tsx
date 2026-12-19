import React from 'react';
import { describe, expect, it } from 'vitest';
import { render, screen } from '@testing-library/react';
import Navigation from './Navigation';

describe('Navigation', () => {
    it('links to the site sections', () => {
        render(<Navigation />);

        expect(screen.getByText("Zoey's Personal Website").closest('a')).toHaveAttribute('href', '/');
        expect(screen.getByRole('link', { name: 'Home' })).toHaveAttribute('href', '/');
        expect(screen.getByRole('link', { name: 'Projects' })).toHaveAttribute('href', '/projects');
    });

    it('links to the research site after the projects, in the same tab', () => {
        render(<Navigation />);

        const research = screen.getByRole('link', { name: 'Research' });
        expect(research).toHaveAttribute('href', 'https://zoey-youssef.github.io/research/');
        expect(research).not.toHaveAttribute('target');
        expect(screen.getByRole('link', { name: 'Projects' }).nextElementSibling).toBe(research);
    });

    it('links to external profiles by name', () => {
        render(<Navigation />);

        expect(screen.getByRole('link', { name: 'GitHub' })).toHaveAttribute('href', 'https://github.com/zoey-youssef');
        expect(screen.getByRole('link', { name: 'LinkedIn' }))
            .toHaveAttribute('href', 'https://www.linkedin.com/in/zoey-youssef-3a9ab012b');
    });
});
