import * as create from '../src/create-svg';
import * as template from '../src/color-template';
import * as type from '../src/type';

/**
 * Contract for the `gitblock-dark` theme.
 *
 * It is the dark counterpart of `gitblock`: the same bitmap patterns and the
 * same contribution colours, with only the canvas, the text and the empty-cell
 * colours swapped for dark ones — so a README can pair the two inside a
 * `<picture>` element and follow the reader's colour scheme.
 */

const DAY_MS = 24 * 60 * 60 * 1000;

/** Deterministic calendar, long enough to draw every contribution level. */
const buildUserInfo = (startIso: string, days: number): type.UserInfo => {
    const start = Date.parse(`${startIso}T00:00:00Z`);
    const contributionCalendar = Array.from({ length: days }, (_, index) => {
        const contributionCount = (index * 13) % 41;
        return {
            contributionCount,
            contributionLevel: Math.min(4, Math.floor(contributionCount / 9)),
            date: new Date(start + index * DAY_MS),
        };
    });

    return {
        isHalloween: false,
        contributionCalendar,
        contributesLanguage: [
            { language: 'TypeScript', color: '#3178c6', contributions: 12 },
            { language: 'Rust', color: '#dea584', contributions: 4 },
        ],
        totalContributions: contributionCalendar.reduce(
            (total, day) => total + day.contributionCount,
            0,
        ),
        totalCommitContributions: 40,
        totalIssueContributions: 8,
        totalPullRequestContributions: 6,
        totalPullRequestReviewContributions: 3,
        totalRepositoryContributions: 2,
        totalForkCount: 3,
        totalStargazerCount: 18,
    };
};

// 2026-01-04 is a Sunday, so week 0 is a full week.
const CALENDAR = buildUserInfo('2026-01-04', 31 * 7);

describe('gitblock-dark theme', () => {
    it('renders a dark canvas with dark empty cells', () => {
        const svg = create.createSvg(
            CALENDAR,
            template.GitBlockDarkSettings,
            false,
        );
        expect(svg.startsWith('<svg')).toBe(true);
        expect(svg).toContain('.fill-bg { fill: #0d1117; }');
        expect(svg).toContain('.cont-top-bg-0 { fill: #161b22; }');
    });

    it('leaves the light theme untouched', () => {
        const svg = create.createSvg(CALENDAR, template.GitBlockSettings, false);
        expect(svg).toContain('.fill-bg { fill: #ffffff; }');
    });

    it('reuses the block patterns of the light theme', () => {
        const light = template.GitBlockSettings;
        const dark = template.GitBlockDarkSettings;

        expect(dark.type).toBe('bitmap');
        expect(dark.contribPatterns).toHaveLength(light.contribPatterns.length);

        dark.contribPatterns.forEach((pattern, index) => {
            expect(pattern.top.bitmap).toEqual(
                light.contribPatterns[index].top.bitmap,
            );
            expect(pattern.top.width).toBe(light.contribPatterns[index].top.width);
        });
    });

    it('recolours only the empty cell, keeping levels 1 to 4 identical', () => {
        const light = template.GitBlockSettings;
        const dark = template.GitBlockDarkSettings;

        expect(dark.contribPatterns[0].top.backgroundColor).not.toBe(
            light.contribPatterns[0].top.backgroundColor,
        );
        for (let index = 1; index < dark.contribPatterns.length; index += 1) {
            expect(dark.contribPatterns[index].top.backgroundColor).toBe(
                light.contribPatterns[index].top.backgroundColor,
            );
            expect(dark.contribPatterns[index].top.foregroundColor).toBe(
                light.contribPatterns[index].top.foregroundColor,
            );
        }
    });
});
