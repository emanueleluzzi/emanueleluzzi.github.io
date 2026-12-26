/**
 * POPULATE WEBSITE FROM CONFIG
 */

document.addEventListener('DOMContentLoaded', function() {

    if (typeof CONFIG === 'undefined') {
        console.error('CONFIG not found. Make sure config.js is loaded before populate.js');
        return;
    }

    // ===================================
    // POPULATE INTRO SECTION
    // ===================================
    document.querySelector('.nav-name').textContent = CONFIG.name;
    document.querySelector('.intro h1').textContent = CONFIG.name;
    document.querySelector('.intro .subtitle').textContent = CONFIG.title;
    document.querySelector('.intro .affiliation').textContent = CONFIG.affiliation;

    // Optional visiting position — the element is removed (not hidden) when unset,
    // so the spacing rules below it don't have to account for an empty line.
    const visitingEl = document.querySelector('.intro .visiting');
    if (visitingEl) {
        if (CONFIG.visiting) visitingEl.textContent = CONFIG.visiting;
        else visitingEl.remove();
    }

    document.querySelector('.profile-image').src = CONFIG.profileImage;
    document.querySelector('.profile-image').alt = CONFIG.name;

    // Optional bio: only rendered when CONFIG.bio is non-empty
    if (CONFIG.bio) {
        const bioEl = document.createElement('div');
        bioEl.className = 'bio';
        bioEl.textContent = CONFIG.bio;
        document.querySelector('.intro .interests').before(bioEl);
    }

    // Research interests -> bulleted list (accepts an array or a comma-separated string)
    const interestsEl = document.querySelector('.intro .interests');
    const interestItems = Array.isArray(CONFIG.interests)
        ? CONFIG.interests
        : (CONFIG.interests || '').split(',').map(s => s.trim()).filter(Boolean);

    if (interestsEl && interestItems.length) {
        interestsEl.innerHTML =
            `<span class="interests-label">Research Interests</span>
             <ul class="interests-list">${interestItems.map(i => `<li>${i}</li>`).join('')}</ul>`;
    } else if (interestsEl) {
        interestsEl.style.display = 'none';
    }

    const contactLinksDiv = document.querySelector('.contact-links');
    contactLinksDiv.innerHTML = '';
    if (CONFIG.links.email)    contactLinksDiv.innerHTML += `<a href="${CONFIG.links.email}">Email</a>`;
    if (CONFIG.links.linkedin) contactLinksDiv.innerHTML += `<a href="${CONFIG.links.linkedin}" target="_blank">LinkedIn</a>`;
    if (CONFIG.links.github)   contactLinksDiv.innerHTML += `<a href="${CONFIG.links.github}" target="_blank">GitHub</a>`;
    if (CONFIG.links.cv)       contactLinksDiv.innerHTML += `<a href="pdf/${CONFIG.links.cv}" target="_blank">CV</a>`;

    // ===================================
    // HELPER: build a paper block
    // ===================================
    // Coauthor names -> links to their homepages, per CONFIG.coauthorLinks.
    // One regex pass (longest names first) so a name is never linked twice.
    function linkCoauthors(text) {
        const map = CONFIG.coauthorLinks;
        if (!text || !map) return text || '';

        const names = Object.keys(map).sort((a, b) => b.length - a.length);
        if (!names.length) return text;

        const pattern = names
            .map(n => n.replace(/[.*+?^${}()|[\]\\]/g, '\\$&'))
            .join('|');

        return text.replace(new RegExp('(' + pattern + ')', 'g'), name =>
            `<a href="${map[name]}" target="_blank" rel="noopener" onclick="event.stopPropagation()">${name}</a>`
        );
    }

    // Conferences/seminars -> "Presentations: A · B · C"
    function buildPresentationsHTML(conference) {
        const items = Array.isArray(conference)
            ? conference
            : (conference || '').split(',').map(s => s.trim()).filter(Boolean);
        if (!items.length) return '';

        // An entry is either a string, or { name, byCoauthor: true } for a talk
        // given by a coauthor — marked with a dagger and explained in a note.
        let anyByCoauthor = false;
        const names = items.map(item => {
            if (typeof item === 'string') return item;
            if (item.byCoauthor) anyByCoauthor = true;
            return item.byCoauthor
                ? `${item.name}<sup class="conf-mark">†</sup>`
                : item.name;
        });

        // The &nbsp; keeps the dot attached to the item before it, so a line
        // never starts with a stray separator.
        const list = names.join('<span class="conf-sep">&nbsp;·</span> ');
        const note = anyByCoauthor
            ? '<div class="conf-note"><sup class="conf-mark">†</sup>Presented by a coauthor.</div>'
            : '';
        return `<div class="paper-conference"><span class="presentations-label">Presentations:</span> ${list}</div>${note}`;
    }

    // featured: the job market paper — same behaviour as any paper, highlighted card
    function buildPaperHTML(paper, featured = false) {
        let linksHTML = '';
        if (paper.comingSoon) {
            linksHTML = '<span class="paper-coming-soon">Draft coming soon</span>';
        } else {
            // stopPropagation so following a link doesn't also expand the card
            const stop = 'target="_blank" rel="noopener" onclick="event.stopPropagation()"';
            // One "Paper" button wherever the paper lives (SSRN, arXiv, a PDF);
            // ssrn/pdf are still read so older entries keep working.
            const paperUrl = paper.link || paper.ssrn || paper.pdf;
            if (paperUrl)       linksHTML += `<a href="${paperUrl}" ${stop}>Paper</a>`;
            if (paper.slides)   linksHTML += `<a href="ppt/${paper.slides}" ${stop}>Slides</a>`;
            if (paper.appendix) linksHTML += `<a href="${paper.appendix}" ${stop}>Appendix</a>`;
        }

        // A title-only entry has nothing to reveal, so it gets no "More" control and
        // isn't clickable — an expander that opens an empty panel reads as broken.
        const hasDetails = Boolean(paper.abstract || paper.figure);

        const footerHTML = (hasDetails || linksHTML) ? `
                <div class="paper-footer-row">
                    ${hasDetails ? '<span class="expand-icon">More ›</span>' : '<span></span>'}
                    <div class="paper-footer-links">${linksHTML}</div>
                </div>` : '';

        const detailsHTML = hasDetails ? `
                <div class="paper-details">
                    <div class="paper-content">
                        <div class="paper-text">
                            ${paper.abstract ? `<div class="abstract-text">${paper.abstract}</div>` : ''}
                        </div>
                        ${paper.figure ? `
                        <div class="paper-figure">
                            <img src="${paper.figure}" alt="Paper Figure">
                            ${paper.figureCaption ? `<div class="figure-caption">${paper.figureCaption}</div>` : ''}
                        </div>` : ''}
                    </div>
                </div>` : '';

        return `
            <div class="paper-item${hasDetails ? '' : ' paper-item-static'}${featured ? ' paper-featured' : ''}"${hasDetails ? ' onclick="togglePaper(this)"' : ''}>
                <div class="paper-title-section">
                    <div class="paper-title">${paper.title}</div>
                    ${paper.status ? `<div class="paper-status">${paper.status}</div>` : ''}
                    <div class="paper-coauthors">${linkCoauthors(paper.coauthors)}</div>
                    ${buildPresentationsHTML(paper.conference)}
                    ${paper.prizes ? `<div class="paper-prizes">${paper.prizes}</div>` : ''}
                </div>
                ${footerHTML}
                ${detailsHTML}
            </div>
        `;
    }

    // ===================================
    // POPULATE JOB MARKET PAPER
    // ===================================
    const jmpSlot = document.querySelector('#job-market-paper');
    if (jmpSlot) {
        if (CONFIG.jobMarketPaper) jmpSlot.innerHTML = buildPaperHTML(CONFIG.jobMarketPaper, true);
        else jmpSlot.remove();
    }

    // ===================================
    // POPULATE WORKING PAPERS
    // ===================================
    const papersList = document.querySelector('.papers-list');
    if (papersList) {
        papersList.innerHTML = CONFIG.papers.map(p => buildPaperHTML(p)).join('');
    }

    // ===================================
    // POPULATE WORK IN PROGRESS
    // ===================================
    // Hidden entirely when there is nothing in progress to show
    const wipList = document.querySelector('.wip-list');
    if (wipList) {
        const wip = CONFIG.workInProgress || [];
        if (wip.length) wipList.innerHTML = wip.map(p => buildPaperHTML(p)).join('');
        else document.querySelector('#work-in-progress')?.remove();
    }

    // ===================================
    // POPULATE DISCUSSIONS
    // ===================================
    const discussionsContent = document.querySelector('.discussions-content');
    if (discussionsContent) {
        discussionsContent.innerHTML = CONFIG.discussions.map(discussion => `
            <div class="discussion-item">
                <span class="discussion-title">${discussion.title}</span>
                <span class="discussion-authors">${discussion.authors || ''}</span>
                ${discussion.authors && discussion.date ? '<span class="discussion-sep">·</span>' : ''}
                <span class="discussion-date">${discussion.date}</span>
                ${discussion.ppt ? `<a href="ppt/${discussion.ppt}" target="_blank" class="discussion-link">slides</a>` : ''}
                ${discussion.description ? `<span class="discussion-desc">${discussion.description}</span>` : ''}
            </div>
        `).join('');
    }

    // ===================================
    // POPULATE TEACHING
    // ===================================
    const teachingContent = document.querySelector('.teaching-content');
    if (teachingContent) {
        teachingContent.innerHTML = CONFIG.teaching.map(course => `
            <div class="course-item">
                <span class="course-title">${course.title}</span>
                <span class="course-sep">·</span>
                <span class="course-details">${course.role ? course.role + ' — ' : ''}${course.employer} | ${course.semester}${course.level ? ' | ' + course.level : ''}</span>
                ${course.description ? `<span class="course-description">${course.description}</span>` : ''}
            </div>
        `).join('');
    }

    // ===================================
    // POPULATE FOOTER
    // ===================================
    const footer = document.querySelector('footer');
    if (footer) {
        footer.innerHTML = `${CONFIG.footer.copyright}. Last updated: ${CONFIG.footer.lastUpdated}.`;
    }

    // ===================================
    // UPDATE PAGE TITLE & META
    // ===================================
    document.title = CONFIG.seo.pageTitle;
    document.querySelector('meta[name="description"]').content = CONFIG.seo.description;
    document.querySelector('meta[name="keywords"]').content = CONFIG.seo.keywords;

});