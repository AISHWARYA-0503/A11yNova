
const { chromium } = require("playwright");
const AxeBuilder = require("@axe-core/playwright").default;

// Check whether an IP address is private or local
const net = require("node:net");
const dns = require("node:dns").promises;

function isPrivateIP(ip) {
    if (net.isIPv4(ip)) {
        const parts = ip.split(".").map(Number);

        return (
            parts[0] === 10 ||
            parts[0] === 127 ||
            parts[0] === 0 ||
            (parts[0] === 169 && parts[1] === 254) ||
            (parts[0] === 172 && parts[1] >= 16 && parts[1] <= 31) ||
            (parts[0] === 192 && parts[1] === 168) ||
            (parts[0] === 100 && parts[1] >= 64 && parts[1] <= 127)
        );
    }

    if (net.isIPv6(ip)) {
        const address = ip.toLowerCase();

        return (
            address === "::1" ||
            address === "::" ||
            address.startsWith("fc") ||
            address.startsWith("fd") ||
            address.startsWith("fe8") ||
            address.startsWith("fe9") ||
            address.startsWith("fea") ||
            address.startsWith("feb") ||
            address.startsWith("::ffff:")
        );
    }

    return true;
}

// Validate public website URLs
async function validateWebsiteURL(value) {
    let parsed;

    try {
        parsed = new URL(value);
    } catch {
        throw new Error("Please enter a valid website URL.");
    }

    if (!["http:", "https:"].includes(parsed.protocol)) {
        throw new Error("Only HTTP and HTTPS websites are allowed.");
    }

    if (parsed.username || parsed.password) {
        throw new Error("URLs containing login credentials are not allowed.");
    }

    const hostname = parsed.hostname.toLowerCase();

    if (
        hostname === "localhost" ||
        hostname.endsWith(".localhost") ||
        hostname.endsWith(".local") ||
        hostname.endsWith(".internal")
    ) {
        throw new Error("Local and private websites cannot be scanned.");
    }

    const addresses = net.isIP(hostname)
        ? [{ address: hostname }]
        : await dns.lookup(hostname, { all: true });

    if (!addresses.length || addresses.some(item => isPrivateIP(item.address))) {
        throw new Error("Private or local network addresses cannot be scanned.");
    }

    return parsed.toString();
}

// Calculate an indicative accessibility score
function calculateScore(issues) {
    let penalty = 0;

    issues.forEach(issue => {
        const count = issue.nodes.length;

        switch (issue.impact) {
            case "critical":
                penalty += count * 10;
                break;
            case "serious":
                penalty += count * 5;
                break;
            case "moderate":
                penalty += count * 3;
                break;
            case "minor":
                penalty += count;
                break;
            default:
                penalty += count * 3;
        }
    });

    return Math.max(0, Math.min(100, 100 - penalty));
}

// Main website accessibility scanner
async function scanWebsite(websiteURL) {
    const validURL = await validateWebsiteURL(websiteURL);

    let browser;

    try {
        browser = await chromium.launch({
            headless: true
        });

        const context = await browser.newContext({
            ignoreHTTPSErrors: false
        });

        // Block private-network requests, including redirects and subresources.
        await context.route("**/*", async route => {
            try {
                const requestURL = new URL(route.request().url());

                if (!["http:", "https:"].includes(requestURL.protocol)) {
                    return route.abort();
                }

                const host = requestURL.hostname.toLowerCase();

                if (
                    host === "localhost" ||
                    host.endsWith(".localhost") ||
                    host.endsWith(".local") ||
                    host.endsWith(".internal")
                ) {
                    return route.abort();
                }

                const ips = net.isIP(host)
                    ? [{ address: host }]
                    : await dns.lookup(host, { all: true });

                if (!ips.length || ips.some(item => isPrivateIP(item.address))) {
                    return route.abort();
                }

                return route.continue();

            } catch {
                return route.abort();
            }
        });

        const page = await context.newPage();

        await page.goto(validURL, {
            waitUntil: "domcontentloaded",
            timeout: 30000
        });

        // Allow dynamically loaded page content to settle.
        await page.waitForLoadState("networkidle", {
            timeout: 5000
        }).catch(() => { });

        // Run axe-core accessibility tests.
        const results = await new AxeBuilder({
            page
        }).withTags([
            "wcag2a",
            "wcag2aa",
            "wcag21a",
            "wcag21aa",
            "wcag22aa"
        ]).analyze();

        const violations = results.violations;

        // Count affected HTML nodes by severity.
        const summary = {
            critical: 0,
            serious: 0,
            moderate: 0,
            minor: 0
        };

        violations.forEach(violation => {
            const impact = violation.impact || "moderate";

            if (summary[impact] !== undefined) {
                summary[impact] += violation.nodes.length;
            }
        });

        const score = calculateScore(violations);

        return {
            websiteURL: validURL,
            pageTitle: await page.title(),
            score,
            totalIssues: violations.reduce(
                (total, issue) => total + issue.nodes.length,
                0
            ),
            summary,
            violations
        };

    } finally {
        if (browser) {
            await browser.close();
        }
    }
}

module.exports = {
    scanWebsite
};
