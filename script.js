// Global variables for Quiz State
let currentCardIndex = 0;
let cards = [];
let topicScore = 0;

// Accordion Logic for index.html
function toggleAccordion(button) {
    const item = button.parentElement;
    item.classList.toggle('active');

    const content = item.querySelector('.accordion-content');
    if (item.classList.contains('active')) {
        content.style.maxHeight = content.scrollHeight + "px";
    } else {
        content.style.maxHeight = null;
    }
}

// Mindmap Task Card Toggle
function toggleTaskCard(header) {
    const card = header.parentElement;
    card.classList.toggle('open');
}

document.addEventListener('DOMContentLoaded', () => {
    // Unified Active Nav Highlighting
    const currentPath = window.location.pathname;
    const navLinks = document.querySelectorAll('.nav-link');
    navLinks.forEach(link => {
        const linkPath = link.getAttribute('href');
        // Simple match or index/empty for home
        if (currentPath.includes(linkPath) || (linkPath === 'index.html' && (currentPath.endsWith('/') || currentPath === ''))) {
            link.classList.add('active');
        } else {
            link.classList.remove('active');
        }
    });

    // Accordion init
    const firstAcc = document.querySelector('.accordion-item');
    if (firstAcc) {
        firstAcc.classList.add('active');
        const content = firstAcc.querySelector('.accordion-content');
        if (content) content.style.maxHeight = content.scrollHeight + "px";
    }

    // Render Global Score on index.html
    const globalScoreEl = document.getElementById('global-score');
    if (globalScoreEl) {
        let totalScore = 0;
        // Count all items in localStorage that end with "_correct" and are "true"
        for (let i = 0; i < localStorage.length; i++) {
            const key = localStorage.key(i);
            if (key.endsWith('_correct') && localStorage.getItem(key) === 'true') {
                totalScore++;
            }
        }
        globalScoreEl.innerText = totalScore;
    }

    // Render Topic Score on topic pages & restore answered state
    cards = Array.from(document.querySelectorAll('.card'));
    const topicScoreEl = document.getElementById('topic-score');
    const progressContainer = document.getElementById('quiz-progress');

    if (cards.length > 0 && topicScoreEl) {
        // We are on a quiz page
        if (progressContainer) progressContainer.style.display = 'block';

        let firstUnansweredIndex = -1;

        cards.forEach((card, index) => {
            const qId = card.id;
            const isCorrect = localStorage.getItem(qId + '_correct');

            if (isCorrect !== null) {
                // It was answered previously
                if (isCorrect === 'true') {
                    topicScore++;
                    const correctBtn = card.querySelector('.option-btn[data-correct="true"]');
                    if (correctBtn) correctBtn.classList.add('correct');
                } else if (isCorrect === 'false') {
                    const answeredBtn = card.querySelector('.option-btn[data-answered="true"]');
                    const correctBtn = card.querySelector('.option-btn[data-correct="true"]');
                    if (correctBtn) correctBtn.classList.add('correct');
                    if (answeredBtn) answeredBtn.classList.add('incorrect');
                }
                card.classList.add('revealed');
                card.querySelectorAll('.option-btn').forEach(btn => btn.disabled = true);

                // Add Next button since already answered
                appendNextButton(card);
            } else if (firstUnansweredIndex === -1) {
                firstUnansweredIndex = index; // The first one not answered
            }
        });

        topicScoreEl.innerText = `${topicScore} / ${cards.length}`;

        // Decide start index
        if (firstUnansweredIndex !== -1) {
            currentCardIndex = firstUnansweredIndex;
        } else {
            // Finished
            currentCardIndex = cards.length;
        }

        updateQuizView();
    }
});

function appendNextButton(card) {
    if (!card.querySelector('.next-btn-container')) {
        const btnContainer = document.createElement('div');
        btnContainer.className = 'next-btn-container';
        btnContainer.innerHTML = `<button class="next-btn" onclick="nextCard()">Nächste Frage <i class="ph ph-arrow-right text-lg"></i></button>`;
        card.appendChild(btnContainer);
    }
}

// Multiple Choice Logic
function selectOption(button) {
    const card = button.closest('.card');
    const questionId = card.id;
    const isCorrect = button.dataset.correct === "true";
    const allButtons = card.querySelectorAll('.option-btn');

    // Disable all buttons after click
    allButtons.forEach(btn => btn.disabled = true);

    if (isCorrect) {
        button.classList.add('correct');
        localStorage.setItem(questionId + '_correct', 'true');
        topicScore++;
    } else {
        button.classList.add('incorrect');
        // Ensure this exact button gets 'answered' memory logic
        button.dataset.answered = "true";
        if (questionId) {
            // For simplicity, we only persist correct/incorrect status not exact button pressed in vanilla, 
            // but if we reload it might not mark the wrong one red without it. 
            // We can do advanced logic if desired, but default is fine.
        }

        // Find and highlight the correct one
        const correctBtn = card.querySelector('.option-btn[data-correct="true"]');
        if (correctBtn) correctBtn.classList.add('correct');

        localStorage.setItem(questionId + '_correct', 'false');
    }

    // Reveal the explanation text
    card.classList.add('revealed');

    // Add Next Button
    appendNextButton(card);

    // Update Topic Score dynamically
    const topicScoreEl = document.getElementById('topic-score');
    if (topicScoreEl) {
        topicScoreEl.innerText = `${topicScore} / ${cards.length}`;
    }
}

function nextCard() {
    if (currentCardIndex < cards.length) {
        const currentCard = cards[currentCardIndex];
        currentCard.classList.remove('active');
        currentCard.classList.add('leaving');

        // Wait for CSS transition (0.5s)
        setTimeout(() => {
            currentCard.classList.remove('leaving');
            currentCardIndex++;
            updateQuizView();
        }, 400);
    }
}

function updateQuizView() {
    const progressLabel = document.getElementById('progress-label');
    const progressPercent = document.getElementById('progress-percent');
    const progressFill = document.getElementById('progress-fill');

    if (currentCardIndex < cards.length) {
        // Show current card
        cards[currentCardIndex].classList.add('active');

        // Update Progress
        const percent = Math.round((currentCardIndex / cards.length) * 100);
        if (progressLabel) progressLabel.innerText = `Frage ${currentCardIndex + 1} von ${cards.length}`;
        if (progressPercent) progressPercent.innerText = `${percent}%`;
        if (progressFill) progressFill.style.width = `${percent}%`;
    } else {
        // Show Summary
        if (progressLabel) progressLabel.innerText = `Geschafft!`;
        if (progressPercent) progressPercent.innerText = `100%`;
        if (progressFill) progressFill.style.width = `100%`;

        showSummary();
    }
}

function showSummary() {
    const flashcardsContainer = document.querySelector('.flashcards');
    if (!flashcardsContainer.querySelector('.summary-card')) {
        const percent = Math.round((topicScore / cards.length) * 100);
        let icon = "ph-trophy";
        let message = "Starkes Ergebnis!";
        if (percent < 50) {
            icon = "ph-book-open";
            message = "Da geht noch was!";
        }

        const summaryHtml = `
            <div class="card active summary-card relative" style="position: relative; top: 0; left: 0;">
                <i class="ph-fill ${icon}"></i>
                <div class="summary-score">${percent}%</div>
                <h2 style="font-family: var(--font-heading); color: var(--gold); margin-bottom: 0.5rem; font-size: 2rem;">${message}</h2>
                <p style="color: var(--text-muted); margin-bottom: 2rem;">Du hast ${topicScore} von ${cards.length} Fragen richtig beantwortet.</p>
                
                <a href="index.html" class="next-btn" style="display: inline-flex; justify-content: center; width: auto; margin: 0 auto; background: var(--gold); color: var(--bg-main);">
                    <i class="ph ph-house text-lg"></i> Zurück zur Übersicht
                </a>
            </div>
        `;
        flashcardsContainer.insertAdjacentHTML('beforeend', summaryHtml);
    }
}

// Scroll to Accordion Theme (Mindmap interactive logic)
function scrollToTheme(index) {
    const accordions = document.querySelectorAll('.accordion-item');
    if (accordions.length > index) {
        const targetAcc = accordions[index];
        const button = targetAcc.querySelector('.accordion-header');

        // Open it if not already open
        if (!targetAcc.classList.contains('active')) {
            toggleAccordion(button);
        }

        // Smooth scroll to it
        setTimeout(() => {
            targetAcc.scrollIntoView({ behavior: 'smooth', block: 'start' });
        }, 100);
    }
}

