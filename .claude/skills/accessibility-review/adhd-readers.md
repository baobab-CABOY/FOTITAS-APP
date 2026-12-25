# Designing for readers with ADHD

**Very little of this is tested with people who have ADHD.** The few direct studies are small or narrow, and none of those verified here tests a normal web page or README. We have no verified evidence on table row shading, specific color-blind-safe palettes, or next-step cues for ADHD readers. That is a gap in what we verified, not proof that no research exists.

Passing WCAG 2.2 does not show that a page is designed for ADHD readers. This file is not a full accessibility audit: it omits checks such as text contrast, reflow, text spacing and keyboard access. Run those from the other reference files. Report only the "Required" items as failures of required criteria. Report the others as suggestions with their mark.

## Required (WCAG A)

1. **Let readers stop motion.** Applies to anything that moves, blinks or scrolls automatically for more than five seconds next to other content, unless the movement is essential. Auto-updating content has its own clause with no five-second threshold.
   - How: remove the motion, or add a visible control that pauses, stops or hides it. Check GIFs too (our example).
   - Source: [WCAG 2.2][wcag], [2.2.2 explanation][motion]
2. **Never let color alone carry meaning.**
   - How: add a text label, icon or pattern to badges, status marks and call-outs (our examples). A lightness difference of 3:1 or more can count as the second cue, unless the reader must identify the specific color.
   - Source: [WCAG 2.2][wcag]

## Advised (not tested with ADHD)

3. **Put the most important information first.**
   - How: open the page with what this is and what to do first.
   - Source: [GOV.UK structure][structure], [COGA][coga]
4. **Make the page easy to scan.**
   - How: write descriptive headings that lead with the key words. On long pages, add a list of jump links.
   - Source: [GOV.UK structure][structure], [GOV.UK accordion][accordion]
5. **Keep text in small pieces.**
   - How: give each paragraph one topic and use short sentences. Try splitting English paragraphs over 50 words. Turn three or more items into a list.
   - Source: [COGA][coga], [GOV.UK structure][structure]
6. **Do not make readers remember steps.**
   - How: show each step separately, including steps that seem obvious, preferably numbered or bulleted. For instructions that depend on conditions, try an if/then table.
   - Source: [COGA][coga]
7. **Keep what everyone needs visible.**
   - How: before you collapse anything, try cutting content, splitting the page, adding headings or adding jump links. Use a collapsible section only when user research shows it helps. Applying this to README `<details>` blocks is our inference.
   - Source: [GOV.UK accordion][accordion]
8. **Separate sections clearly.**
   - How: use white space, borders or call-out boxes. A background color change works as a divider only if the contrast is strong enough.
   - Source: [COGA][coga]
9. **Keep the page still.**
   - How: do not move or update content or controls unless the user causes it, including during page load. If content changes during load, a clear loading indicator is allowed.
   - Source: [COGA][coga]

## Stretch (WCAG AAA)

10. **Make lines easy to follow.** The criterion (1.4.8) only requires a way to get these settings. Using them as page defaults is our recommendation. It also covers user-selectable colors and 200% resizing without horizontal scrolling.
    - How: keep lines at 80 characters or fewer, do not justify text, set line spacing to at least 1.5, and set paragraph spacing to at least 1.5 times the line spacing.
    - Source: [WCAG 2.2][wcag]
11. **Let readers turn off non-essential animation that their actions trigger.**
    - How: see `target-size-and-motion.md` for motion checks.
    - Source: [WCAG 2.2][wcag]

## Team convention (weak or no evidence)

12. **Give readers control of reading aids.** This rests on very small preference studies. Treat it as an idea to test.
    - How: offer adjustments, especially for typography. Let persistent helpers be hidden or fade. This does not justify hiding controls.
    - Source: [2026 work-in-progress paper][helpers]
13. **Put color emphasis on information that matters to the task.** This is a design inference from one old study of children with attention problems, not clearly diagnosed with ADHD.
    - How: do not color arbitrary items. Keep the second cue from item 2.
    - Source: [1988 study][emphasis] (abstract only checked)
14. **Try the page with a few readers who have ADHD.**
    - Source: none; our suggestion.

Do not build one-word-at-a-time reading into pages. One online experiment with students found a comprehension gain for those with ADHD, but it has no replication that we found. [Source][rsvp]

## Team convention (one reader's feedback on one page, not a study)

These were tried on a documentation page and liked. That does not show that they help other readers.

- **Say what the thing is first.** Use two plain sentences.
- **Add a "Jump to" line** near the top, with links to the main sections.
- **Roll up install steps by tool**, so a reader picks one. Keep what the software reads, writes and deletes open. This collapses content, so the caution in item 7 applies: one reader's feedback is not user research.
- **Give call-out boxes a text label and a border.** Do not rely on color.
- **Shade table rows**, add row lines and keep the header visible.
- **Show a short numbered "order from here" list:** what is done, what is now and what waits on the reader.
- **Offer options, with the recommended one first,** instead of open questions.

[wcag]: https://www.w3.org/TR/WCAG22/
[motion]: https://www.w3.org/WAI/WCAG21/Understanding/pause-stop-hide.html
[coga]: https://www.w3.org/TR/coga-usable/
[structure]: https://guidance.publishing.service.gov.uk/writing-to-gov-uk-standards/writing-guidelines/clear-structure/
[accordion]: https://design-system.service.gov.uk/components/accordion/
[helpers]: https://dl.gi.de/items/acf9a561-3289-4546-bd72-5906c89e424a
[emphasis]: https://doi.org/10.1177/001440298805400411
[rsvp]: https://resolve.cambridge.org/core/services/aop-cambridge-core/content/view/33851CEA7C1AC6193D088D4D5551ED3C/S1355617725101628a.pdf/reading-without-eye-movements-improving-reading-comprehension-in-young-adults-with-attention-deficithyperactivity-disorder-adhd.pdf
