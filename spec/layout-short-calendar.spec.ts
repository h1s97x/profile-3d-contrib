import { JSDOM } from 'jsdom';
import * as d3 from 'd3';
import * as contrib from '../src/create-3d-contrib';
import * as create from '../src/create-svg';
import * as template from '../src/color-template';
import * as type from '../src/type';

/**
 * Layout contract for calendars shorter than a year.
 *
 * A CNB account created mid-year only has a few months of calendar, and the
 * grid used to be pinned to the bottom edge of the canvas by
 * `offsetY = height - (weekcount + 7) * dy`, which dropped a ~31-week grid on
 * top of the language pie and the bottom statistics. The grid is now anchored
 * on a full year (see FULL_YEAR_WEEKS in create-3d-contrib.ts), so a short
 * calendar occupies exactly the cells it would occupy in a full-year image.
 *
 * The 18 existing render snapshots already pin the full-year output; these
 * cases cover the short-calendar side of the same contract.
 */

const WIDTH = 1280;
const HEIGHT = 850;
const DAY_MS = 24 * 60 * 60 * 1000;

/** Isometric grid geometry, mirrored from create-3d-contrib.ts. */
const ANGLE = 30;
const DX = WIDTH / 64;
const DY = DX * Math.tan((ANGLE * 2 * Math.PI) / 360);
const DXX = DX * 0.9;
const DYY = DY * 0.9;

/** Language pie, mirrored from create-svg.ts / create-pie-language.ts. */
const PIE_HEIGHT = 200 * 1.3;
const PIE_WIDTH = PIE_HEIGHT * 2;
const PIE_X = 40;
const PIE_Y = HEIGHT - PIE_HEIGHT - 70;
const PIE_RADIUS = PIE_HEIGHT / 2;
const PIE_CENTER = { x: PIE_X + PIE_RADIUS, y: PIE_Y + PIE_RADIUS };
/** outerRadius (radius - margin) plus the 2px stroke. */
const PIE_OUTER_RADIUS = PIE_RADIUS - PIE_RADIUS / 10 + 2;
/**
 * Legend block: markers and labels start at `radius * 2.1` and the first row
 * never starts higher than ~38px below the pie box (6 rows at most).
 */
const LEGEND: Box = {
    left: PIE_X + PIE_RADIUS * 2.1,
    top: PIE_Y + 35,
    right: PIE_X + PIE_WIDTH,
    bottom: PIE_Y + PIE_HEIGHT,
};

/** Radar chart, mirrored from create-svg.ts / create-radar-contrib.ts. */
const RADAR_WIDTH = 400 * 1.3;
const RADAR_HEIGHT = (RADAR_WIDTH * 3) / 4;
const RADAR_CENTER = {
    x: WIDTH - RADAR_WIDTH - 40 + RADAR_WIDTH / 2,
    y: 70 + (RADAR_HEIGHT / 2) * 1.1,
};
/** (height / 2) * 0.8 plus a stroke margin. */
const RADAR_RADIUS = (RADAR_HEIGHT / 2) * 0.8 + 4;

/** Bottom statistics: 32px bold text on the `height - 20` baseline. */
const BOTTOM_BAND_TOP = HEIGHT - 50;

interface Box {
    left: number;
    top: number;
    right: number;
    bottom: number;
}

interface Point {
    x: number;
    y: number;
}

const intersects = (a: Box, b: Box): boolean =>
    a.left < b.right && a.right > b.left && a.top < b.bottom && a.bottom > b.top;

/** Distance from a point to a box; 0 when the point is inside it. */
const distanceToBox = (box: Box, point: Point): number =>
    Math.hypot(
        Math.max(box.left - point.x, 0, point.x - box.right),
        Math.max(box.top - point.y, 0, point.y - box.bottom),
    );

/** Bar height, mirrored from create-3d-contrib.ts. */
const barHeight = (count: number): number =>
    Math.log10(count / 20 + 1) * 144 + 3;

/**
 * Deterministic calendar starting on a Sunday, so week 0 is a full week and
 * the layout maths stays readable in failures.
 */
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

/** Render only the calendar, so every `g[transform]` is a bar. */
const renderBars = (userInfo: type.UserInfo): Point[] => {
    const fakeDom = new JSDOM(
        '<!DOCTYPE html><html><body><div class="container"></div></body></html>',
    );
    const container = d3.select(fakeDom.window.document).select('.container');
    const svg = container.append('svg');
    contrib.create3DContrib(
        svg,
        userInfo,
        0,
        0,
        WIDTH,
        HEIGHT,
        template.GitBlockSettings,
        false,
    );

    return Array.from(
        fakeDom.window.document.querySelectorAll('g[transform]'),
    ).map((node) => {
        const transform = node.getAttribute('transform') ?? '';
        const match = /translate\(([-\d.]+)\s+([-\d.]+)\)/.exec(transform);
        if (!match) {
            throw new Error(`unexpected bar transform: ${transform}`);
        }
        return { x: Number(match[1]), y: Number(match[2]) };
    });
};

/**
 * Conservative footprint of a bar: the top face is a rhombus `2 * dxx` wide and
 * `2 * dyy` tall, and the body hangs `calHeight` below it.
 */
const footprints = (userInfo: type.UserInfo, bars: Point[]): Box[] =>
    userInfo.contributionCalendar.map((day, index) => {
        const height = barHeight(day.contributionCount);
        const baseY = bars[index].y + height;
        return {
            left: bars[index].x,
            top: baseY - height - DYY,
            right: bars[index].x + 2 * DXX,
            bottom: baseY + DYY,
        };
    });

// 2026-01-04 is a Sunday.
const FULL_YEAR = buildUserInfo('2026-01-04', 53 * 7);
const SHORT = buildUserInfo('2026-01-04', 31 * 7);
const LONGER_THAN_A_YEAR = buildUserInfo('2026-01-04', 54 * 7);

describe('short-calendar layout', () => {
    const shortBars = renderBars(SHORT);
    const fullBars = renderBars(FULL_YEAR);
    const shortFootprints = footprints(SHORT, shortBars);

    it('anchors a short calendar exactly where the full-year grid puts it', () => {
        expect(shortBars).toHaveLength(SHORT.contributionCalendar.length);
        expect(shortBars).toEqual(fullBars.slice(0, shortBars.length));
    });

    it('keeps a short calendar inside the canvas', () => {
        for (const box of shortFootprints) {
            expect(box.left).toBeGreaterThanOrEqual(0);
            expect(box.top).toBeGreaterThanOrEqual(0);
            expect(box.right).toBeLessThanOrEqual(WIDTH);
            expect(box.bottom).toBeLessThanOrEqual(HEIGHT);
        }
    });

    it('keeps a short calendar clear of the language pie and its legend', () => {
        for (const box of shortFootprints) {
            expect(distanceToBox(box, PIE_CENTER)).toBeGreaterThan(
                PIE_OUTER_RADIUS,
            );
            expect(intersects(box, LEGEND)).toBe(false);
        }
    });

    it('keeps a short calendar clear of the radar chart', () => {
        for (const box of shortFootprints) {
            expect(distanceToBox(box, RADAR_CENTER)).toBeGreaterThan(
                RADAR_RADIUS,
            );
        }
    });

    it('keeps a short calendar clear of the bottom statistics', () => {
        for (const box of shortFootprints) {
            expect(box.bottom).toBeLessThan(BOTTOM_BAND_TOP);
        }
    });

    it('still uses its own week count for calendars longer than a year', () => {
        const longerBars = renderBars(LONGER_THAN_A_YEAR);
        // 54 weeks => offsetY moves up by exactly one row (dy).
        expect(longerBars[0].y).toBeCloseTo(fullBars[0].y - DY, 1);
    });
});

describe('short calendar end to end', () => {
    it('renders the light gitblock theme', () => {
        const svg = create.createSvg(SHORT, template.GitBlockSettings, false);
        expect(svg.startsWith('<svg')).toBe(true);
        expect(svg).toContain('.fill-bg { fill: #ffffff; }');
    });
});
