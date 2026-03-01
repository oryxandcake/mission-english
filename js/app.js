/* === MISSION ENGLISH APP === */

const App = {
    currentScreen: 'dashboard',
    currentModuleId: null,
    currentMode: null,
    screenHistory: [],

    // Exercise state
    exercise: {
        terms: [],
        index: 0,
        score: 0,
        correct: 0,
        total: 0,
        xpEarned: 0,
    },

    // NATO trainer state
    nato: {
        word: '',
        letters: [],
        currentIndex: 0,
        wordsCompleted: 0,
    },

    // Radio trainer state
    radio: {
        scenario: null,
        lineIndex: 0,
        score: 0,
    },

    /* ===== INIT ===== */
    init() {
        State.init();
        this.renderDashboard();
        this.updateHeader();
        this.checkAchievements(true); // silent check on load
    },

    /* ===== NAVIGATION ===== */
    navigate(screen) {
        if (screen !== this.currentScreen) {
            this.screenHistory.push(this.currentScreen);
        }
        this.showScreen(screen);
    },

    showScreen(screenId) {
        document.querySelectorAll('.screen').forEach(s => s.classList.remove('active'));
        const el = document.getElementById('screen-' + screenId);
        if (el) el.classList.add('active');
        this.currentScreen = screenId;

        // Update nav
        document.querySelectorAll('.nav-btn').forEach(b => b.classList.remove('active'));
        const navMap = { dashboard: 'dashboard', module: null, exercise: null, complete: null, trainers: 'trainers', nato: 'trainers', radio: 'trainers', profile: 'profile' };
        const navTarget = navMap[screenId];
        if (navTarget) {
            const navBtn = document.querySelector(`.nav-btn[data-screen="${navTarget}"]`);
            if (navBtn) navBtn.classList.add('active');
        }

        // Back button
        const backBtn = document.getElementById('back-btn');
        const showBack = ['module', 'exercise', 'complete', 'nato', 'radio'].includes(screenId);
        backBtn.classList.toggle('hidden', !showBack);

        // Header title
        const title = document.getElementById('header-title');
        if (screenId === 'dashboard') title.textContent = 'MISSION ENGLISH';
        else if (screenId === 'trainers') title.textContent = 'TRAINERS';
        else if (screenId === 'profile') title.textContent = 'PROFILE';
        else if (screenId === 'nato') title.textContent = 'NATO ALPHABET';
        else if (screenId === 'radio') title.textContent = 'RADIO PROTOCOL';

        // Render screen content
        if (screenId === 'dashboard') this.renderDashboard();
        if (screenId === 'profile') this.renderProfile();

        // Scroll to top
        window.scrollTo(0, 0);
    },

    goBack() {
        const prev = this.screenHistory.pop();
        if (prev) {
            this.showScreen(prev);
        } else {
            this.showScreen('dashboard');
        }
    },

    /* ===== HEADER ===== */
    updateHeader() {
        document.getElementById('header-xp-value').textContent = State.data.xp;
    },

    /* ===== TOAST ===== */
    showToast(message) {
        const container = document.getElementById('toast-container');
        const toast = document.createElement('div');
        toast.className = 'toast';
        toast.textContent = message;
        container.appendChild(toast);
        setTimeout(() => toast.remove(), 2500);
    },

    /* ===== MODALS ===== */
    showRankUp(rank) {
        document.getElementById('rankup-rank-name').textContent = rank.en;
        document.getElementById('rankup-rank-name-th').textContent = rank.th;
        document.getElementById('rankup-insignia').textContent = rank.icon;
        document.getElementById('rankup-modal').classList.remove('hidden');
    },

    showAchievementModal(ach) {
        document.getElementById('achievement-icon').textContent = ach.icon;
        document.getElementById('achievement-name').textContent = ach.name;
        document.getElementById('achievement-desc').textContent = ach.desc;
        document.getElementById('achievement-modal').classList.remove('hidden');
    },

    closeModal() {
        document.getElementById('rankup-modal').classList.add('hidden');
        document.getElementById('achievement-modal').classList.add('hidden');
    },

    /* ===== ADD XP ===== */
    addXP(amount) {
        const rankUp = State.addXP(amount);
        this.updateHeader();
        this.showToast('+' + amount + ' XP');
        if (rankUp) {
            setTimeout(() => this.showRankUp(rankUp), 500);
        }
        this.checkAchievements();
    },

    /* ===== DASHBOARD ===== */
    renderDashboard() {
        const rank = State.getRank();
        const progress = State.getRankProgress();

        document.getElementById('rank-insignia').textContent = rank.icon;
        document.getElementById('rank-name').textContent = rank.en;
        document.getElementById('rank-name-th').textContent = rank.th;
        document.getElementById('rank-progress-fill').style.width = progress.pct + '%';
        document.getElementById('rank-progress-label').textContent = progress.label;

        document.getElementById('stat-words').textContent = State.data.wordsLearned.length;
        document.getElementById('stat-quizzes').textContent = State.data.quizzesPassed.length;
        document.getElementById('stat-streak').textContent = State.data.streak;

        // Module grid
        const grid = document.getElementById('module-grid');
        grid.innerHTML = '';
        DATA.modules.forEach(mod => {
            const pct = State.getModuleCompletionPct(mod.id);
            const complete = pct >= 80;
            const card = document.createElement('button');
            card.className = 'module-card' + (complete ? ' completed' : '');
            card.onclick = () => this.showModule(mod.id);
            card.innerHTML = `
                <div class="module-num">${mod.num}</div>
                <div class="module-card-title">${mod.name}</div>
                <div class="module-card-title-th">${mod.nameTh}</div>
                <div class="progress-bar small"><div class="progress-fill" style="width:${pct}%"></div></div>
                <div class="module-card-progress">${pct}%</div>
            `;
            grid.appendChild(card);
        });

        // Achievements row
        const achRow = document.getElementById('achievements-row');
        achRow.innerHTML = '';
        DATA.achievements.forEach(ach => {
            const unlocked = State.data.achievements.includes(ach.id);
            const badge = document.createElement('div');
            badge.className = 'achievement-badge' + (unlocked ? ' unlocked' : '');
            badge.textContent = ach.icon;
            badge.title = ach.name;
            achRow.appendChild(badge);
        });
    },

    /* ===== MODULE DETAIL ===== */
    showModule(moduleId) {
        this.currentModuleId = moduleId;
        const mod = DATA.modules.find(m => m.id === moduleId);
        if (!mod) return;

        document.getElementById('module-title').textContent = mod.name;
        document.getElementById('module-title-th').textContent = mod.nameTh;
        document.getElementById('module-words-count').textContent = mod.terms.length + ' words / คำศัพท์';

        const mp = State.getModuleProgress(moduleId);
        const pct = State.getModuleCompletionPct(moduleId);
        document.getElementById('module-progress-fill').style.width = pct + '%';

        document.getElementById('header-title').textContent = mod.num;
        this.navigate('module');
    },

    /* ===== START EXERCISE MODE ===== */
    startMode(mode) {
        this.currentMode = mode;
        const mod = DATA.modules.find(m => m.id === this.currentModuleId);
        if (!mod) return;

        // Shuffle terms
        const terms = [...mod.terms].sort(() => Math.random() - 0.5);
        this.exercise = {
            terms: terms,
            index: 0,
            score: 0,
            correct: 0,
            total: mode === 'matching' ? Math.min(6, terms.length) : Math.min(10, terms.length),
            xpEarned: 0,
        };

        this.navigate('exercise');
        document.getElementById('header-title').textContent = mode.toUpperCase();
        this.renderExercise();
    },

    renderExercise() {
        const ex = this.exercise;
        const count = ex.index + 1;
        document.getElementById('exercise-count').textContent = count + ' / ' + ex.total;
        document.getElementById('exercise-progress-fill').style.width = ((count - 1) / ex.total * 100) + '%';
        document.getElementById('exercise-score').textContent = 'Score: ' + ex.score;

        const content = document.getElementById('exercise-content');

        switch (this.currentMode) {
            case 'flashcard': this.renderFlashcard(content); break;
            case 'quiz': this.renderQuiz(content); break;
            case 'matching': this.renderMatching(content); break;
            case 'fillblank': this.renderFillBlank(content); break;
            case 'listen': this.renderListen(content); break;
        }
    },

    nextExercise() {
        this.exercise.index++;
        if (this.exercise.index >= this.exercise.total) {
            this.completeExercise();
        } else {
            this.renderExercise();
        }
    },

    completeExercise() {
        const ex = this.exercise;
        // Record results
        if (this.currentMode !== 'flashcard') {
            State.recordQuizResult(this.currentModuleId, this.currentMode, ex.correct, ex.total);
        }
        State.save();

        // Show complete screen
        document.getElementById('complete-score').textContent = ex.score;
        document.getElementById('complete-correct').textContent = ex.correct + '/' + ex.total;
        document.getElementById('complete-xp').textContent = '+' + ex.xpEarned;
        this.showScreen('complete');
    },

    retryExercise() {
        this.startMode(this.currentMode);
    },

    /* ===== FLASHCARD ENGINE ===== */
    renderFlashcard(container) {
        const term = this.exercise.terms[this.exercise.index];
        container.innerHTML = `
            <div class="flashcard-container" onclick="App.flipCard()">
                <div class="flashcard" id="flashcard">
                    <div class="flashcard-face flashcard-front">
                        <div class="flashcard-term">${term.term}</div>
                        <div class="flashcard-hint">Tap to flip / แตะเพื่อพลิก</div>
                    </div>
                    <div class="flashcard-face flashcard-back">
                        <div class="flashcard-translation">${term.th}</div>
                        <div class="flashcard-definition">${term.def}</div>
                        <div class="flashcard-example">"${term.example}"</div>
                    </div>
                </div>
            </div>
            <div class="flashcard-know-btns">
                <button class="btn btn-outline" onclick="App.flashcardAnswer(false)">Still Learning<br><small>ยังไม่แม่น</small></button>
                <button class="btn btn-success" onclick="App.flashcardAnswer(true)">Got It!<br><small>จำได้แล้ว</small></button>
            </div>
        `;
    },

    flipCard() {
        document.getElementById('flashcard').classList.toggle('flipped');
    },

    flashcardAnswer(known) {
        const term = this.exercise.terms[this.exercise.index];
        if (known) {
            State.markWordLearned(term.id);
            this.exercise.correct++;
            this.exercise.score += 5;
            this.exercise.xpEarned += 5;
            this.addXP(5);
        }
        // Track flashcards seen
        const mp = State.getModuleProgress(this.currentModuleId);
        if (!mp.flashcardsSeen.includes(term.id)) {
            mp.flashcardsSeen.push(term.id);
            State.save();
        }
        this.nextExercise();
    },

    /* ===== QUIZ ENGINE ===== */
    renderQuiz(container) {
        const term = this.exercise.terms[this.exercise.index];
        const mod = DATA.modules.find(m => m.id === this.currentModuleId);

        // Generate 3 wrong options
        const otherTerms = mod.terms.filter(t => t.id !== term.id);
        const shuffled = otherTerms.sort(() => Math.random() - 0.5).slice(0, 3);
        const options = [...shuffled.map(t => ({ text: t.th, correct: false })), { text: term.th, correct: true }];
        options.sort(() => Math.random() - 0.5);

        const letters = ['A', 'B', 'C', 'D'];
        container.innerHTML = `
            <div class="quiz-question">
                <div class="quiz-prompt">What does this mean? / คำนี้แปลว่าอะไร?</div>
                <div class="quiz-term">${term.term}</div>
            </div>
            <div class="quiz-options">
                ${options.map((opt, i) => `
                    <button class="quiz-option" data-correct="${opt.correct}" onclick="App.quizAnswer(this, ${opt.correct})">
                        <span class="option-letter">${letters[i]}</span>
                        <span>${opt.text}</span>
                    </button>
                `).join('')}
            </div>
            <div id="quiz-feedback"></div>
        `;
    },

    quizAnswer(el, correct) {
        // Disable all options
        document.querySelectorAll('.quiz-option').forEach(opt => {
            opt.classList.add('disabled');
            if (opt.dataset.correct === 'true') opt.classList.add('correct');
        });
        if (!correct) el.classList.add('incorrect');

        const feedback = document.getElementById('quiz-feedback');
        if (correct) {
            this.exercise.correct++;
            this.exercise.score += 10;
            this.exercise.xpEarned += 10;
            this.addXP(10);
            State.data.totalCorrectAnswers++;
            const term = this.exercise.terms[this.exercise.index];
            State.markWordLearned(term.id);
            feedback.className = 'quiz-feedback correct-feedback';
            feedback.textContent = 'Correct! ถูกต้อง!';
        } else {
            feedback.className = 'quiz-feedback incorrect-feedback';
            feedback.textContent = 'Incorrect / ไม่ถูกต้อง';
        }
        State.save();
        setTimeout(() => this.nextExercise(), 1200);
    },

    /* ===== MATCHING ENGINE ===== */
    renderMatching(container) {
        const count = this.exercise.total;
        const terms = this.exercise.terms.slice(0, count);

        // Shuffle independently
        const leftItems = [...terms].sort(() => Math.random() - 0.5);
        const rightItems = [...terms].sort(() => Math.random() - 0.5);

        this.matching = {
            terms: terms,
            selected: null,
            matched: [],
            side: null,
        };

        container.innerHTML = `
            <div style="margin-bottom:12px;font-size:0.85rem;color:var(--text-secondary);text-align:center;">
                Match English terms with Thai translations<br>จับคู่คำศัพท์ภาษาอังกฤษกับคำแปลภาษาไทย
            </div>
            <div class="matching-container">
                <div class="matching-col" id="match-left">
                    ${leftItems.map(t => `<button class="matching-item en" data-id="${t.id}" data-side="left" onclick="App.matchSelect(this)">${t.term}</button>`).join('')}
                </div>
                <div class="matching-col" id="match-right">
                    ${rightItems.map(t => `<button class="matching-item" data-id="${t.id}" data-side="right" onclick="App.matchSelect(this)">${t.th}</button>`).join('')}
                </div>
            </div>
        `;

        // Update progress display for matching
        document.getElementById('exercise-count').textContent = `0 / ${count} matched`;
        document.getElementById('exercise-progress-fill').style.width = '0%';
    },

    matchSelect(el) {
        const id = el.dataset.id;
        const side = el.dataset.side;

        if (el.classList.contains('matched')) return;

        if (!this.matching.selected) {
            // First selection
            this.matching.selected = { id, side, el };
            el.classList.add('selected');
        } else if (this.matching.selected.side === side) {
            // Same side, switch selection
            this.matching.selected.el.classList.remove('selected');
            this.matching.selected = { id, side, el };
            el.classList.add('selected');
        } else {
            // Different side — check match
            const prev = this.matching.selected;
            if (prev.id === id) {
                // Match!
                prev.el.classList.remove('selected');
                prev.el.classList.add('matched');
                el.classList.add('matched');
                this.matching.matched.push(id);
                this.exercise.correct++;
                this.exercise.score += 10;
                this.exercise.xpEarned += 10;
                this.addXP(10);

                const term = this.matching.terms.find(t => t.id === id);
                if (term) State.markWordLearned(term.id);

                // Update count
                const total = this.exercise.total;
                document.getElementById('exercise-count').textContent = `${this.matching.matched.length} / ${total} matched`;
                document.getElementById('exercise-progress-fill').style.width = (this.matching.matched.length / total * 100) + '%';

                if (this.matching.matched.length === total) {
                    State.data.totalCorrectAnswers += total;
                    State.save();
                    setTimeout(() => this.completeExercise(), 800);
                }
            } else {
                // No match
                prev.el.classList.remove('selected');
                prev.el.classList.add('wrong');
                el.classList.add('wrong');
                setTimeout(() => {
                    prev.el.classList.remove('wrong');
                    el.classList.remove('wrong');
                }, 500);
            }
            this.matching.selected = null;
        }
    },

    /* ===== FILL IN THE BLANK ENGINE ===== */
    renderFillBlank(container) {
        const term = this.exercise.terms[this.exercise.index];
        // Create a sentence with the term blanked out
        const sentence = term.example.replace(new RegExp(term.term, 'gi'), '<span class="fillblank-blank" id="fill-blank">_____</span>');

        container.innerHTML = `
            <div class="fillblank-sentence">
                ${sentence}
                <div class="fillblank-context">💡 ${term.th} — ${term.def}</div>
            </div>
            <div class="fillblank-input-row">
                <input type="text" class="fillblank-input" id="fill-input" placeholder="Type the answer / พิมพ์คำตอบ" autocomplete="off" autocapitalize="off">
                <button class="btn btn-gold" onclick="App.checkFillBlank()">CHECK</button>
            </div>
            <div id="fill-feedback"></div>
        `;

        const input = document.getElementById('fill-input');
        input.focus();
        input.addEventListener('keydown', (e) => {
            if (e.key === 'Enter') this.checkFillBlank();
        });
    },

    checkFillBlank() {
        const input = document.getElementById('fill-input');
        const term = this.exercise.terms[this.exercise.index];
        const answer = input.value.trim();
        const correct = answer.toLowerCase() === term.term.toLowerCase();

        const blank = document.getElementById('fill-blank');
        const feedback = document.getElementById('fill-feedback');

        if (correct) {
            blank.textContent = term.term;
            blank.style.color = 'var(--success-light)';
            blank.style.borderColor = 'var(--success)';
            this.exercise.correct++;
            this.exercise.score += 10;
            this.exercise.xpEarned += 10;
            this.addXP(10);
            State.data.totalCorrectAnswers++;
            State.markWordLearned(term.id);
            feedback.className = 'quiz-feedback correct-feedback';
            feedback.textContent = 'Correct! ถูกต้อง!';
        } else {
            blank.textContent = term.term;
            blank.style.color = 'var(--error-light)';
            blank.style.borderColor = 'var(--error)';
            input.style.borderColor = 'var(--error)';
            feedback.className = 'quiz-feedback incorrect-feedback';
            feedback.innerHTML = `Incorrect. Answer: <strong>${term.term}</strong>`;
        }
        input.disabled = true;
        State.save();
        setTimeout(() => this.nextExercise(), 1500);
    },

    /* ===== LISTEN ENGINE ===== */
    renderListen(container) {
        const term = this.exercise.terms[this.exercise.index];
        const mod = DATA.modules.find(m => m.id === this.currentModuleId);

        // Generate options
        const otherTerms = mod.terms.filter(t => t.id !== term.id);
        const shuffled = otherTerms.sort(() => Math.random() - 0.5).slice(0, 3);
        const options = [...shuffled.map(t => ({ text: t.term, th: t.th, correct: false })), { text: term.term, th: term.th, correct: true }];
        options.sort(() => Math.random() - 0.5);

        container.innerHTML = `
            <div class="listen-container">
                <div class="listen-instruction">Listen and choose the correct word<br>ฟังแล้วเลือกคำที่ถูกต้อง</div>
                <button class="listen-btn" onclick="App.speakTerm('${term.term.replace(/'/g, "\\'")}')">
                    <svg width="36" height="36" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2"><polygon points="11 5 6 9 2 9 2 15 6 15 11 19 11 5"/><path d="M19.07 4.93a10 10 0 0 1 0 14.14M15.54 8.46a5 5 0 0 1 0 7.07"/></svg>
                </button>
                <div class="quiz-options">
                    ${options.map(opt => `
                        <button class="quiz-option" data-correct="${opt.correct}" onclick="App.listenAnswer(this, ${opt.correct})">
                            <span class="option-letter">${opt.text}</span>
                            <span>${opt.th}</span>
                        </button>
                    `).join('')}
                </div>
                <div id="listen-feedback"></div>
            </div>
        `;

        // Auto-play on render
        setTimeout(() => this.speakTerm(term.term), 300);
    },

    speakTerm(text) {
        if ('speechSynthesis' in window) {
            window.speechSynthesis.cancel();
            const utter = new SpeechSynthesisUtterance(text);
            utter.lang = 'en-US';
            utter.rate = 0.8;
            window.speechSynthesis.speak(utter);
        }
    },

    listenAnswer(el, correct) {
        document.querySelectorAll('.quiz-option').forEach(opt => {
            opt.classList.add('disabled');
            if (opt.dataset.correct === 'true') opt.classList.add('correct');
        });
        if (!correct) el.classList.add('incorrect');

        const feedback = document.getElementById('listen-feedback');
        if (correct) {
            this.exercise.correct++;
            this.exercise.score += 10;
            this.exercise.xpEarned += 10;
            this.addXP(10);
            State.data.totalCorrectAnswers++;
            const term = this.exercise.terms[this.exercise.index];
            State.markWordLearned(term.id);
            feedback.className = 'quiz-feedback correct-feedback';
            feedback.textContent = 'Correct! ถูกต้อง!';
        } else {
            feedback.className = 'quiz-feedback incorrect-feedback';
            feedback.textContent = 'Incorrect / ไม่ถูกต้อง';
        }
        State.save();
        setTimeout(() => this.nextExercise(), 1200);
    },

    /* ===== NATO TRAINER ===== */
    startTrainer(type) {
        if (type === 'nato') {
            this.navigate('nato');
            this.startNatoWord();
        } else if (type === 'radio') {
            this.navigate('radio');
            this.startRadioScenario(0);
        }
    },

    startNatoWord() {
        const word = DATA.natoWords[Math.floor(Math.random() * DATA.natoWords.length)];
        this.nato = {
            word: word,
            letters: word.split(''),
            currentIndex: 0,
            wordsCompleted: this.nato.wordsCompleted || 0,
        };

        document.getElementById('nato-word').textContent = word;
        document.getElementById('nato-hint').textContent = `Spell this word using NATO phonetic alphabet (${word.length} letters)\nสะกดคำนี้โดยใช้อักษรสัทศาสตร์นาโต้`;
        document.getElementById('nato-input-area').innerHTML = '';
        document.getElementById('nato-result').innerHTML = '';

        // Render NATO buttons
        const btnsContainer = document.getElementById('nato-buttons');
        const allCodes = Object.values(DATA.natoAlphabet);
        // Show all 26 buttons
        btnsContainer.innerHTML = allCodes.map(code =>
            `<button class="nato-btn" data-code="${code}" onclick="App.natoSelect('${code}')">${code}</button>`
        ).join('');
    },

    natoSelect(code) {
        const expected = DATA.natoAlphabet[this.nato.letters[this.nato.currentIndex]];
        const inputArea = document.getElementById('nato-input-area');

        const chip = document.createElement('span');
        chip.className = 'nato-chip';
        chip.textContent = code;

        if (code === expected) {
            chip.classList.add('correct');
            inputArea.appendChild(chip);
            this.nato.currentIndex++;

            // Check if complete
            if (this.nato.currentIndex >= this.nato.letters.length) {
                this.natoWordComplete();
            }
        } else {
            chip.classList.add('incorrect');
            inputArea.appendChild(chip);
            setTimeout(() => chip.remove(), 600);
        }
    },

    natoWordComplete() {
        this.nato.wordsCompleted++;
        State.data.natoWordsCompleted++;
        State.save();

        this.addXP(15);

        const result = document.getElementById('nato-result');
        result.className = 'nato-result success';
        result.innerHTML = `
            <div>✓ Correct! ถูกต้อง!</div>
            <div style="font-size:0.8rem;margin-top:4px;color:var(--text-secondary)">Words completed: ${this.nato.wordsCompleted}</div>
            <button class="btn btn-gold nato-next-btn" onclick="App.startNatoWord()">NEXT WORD / คำถัดไป</button>
        `;

        // Disable buttons
        document.querySelectorAll('.nato-btn').forEach(b => b.classList.add('used'));
        this.checkAchievements();
    },

    /* ===== RADIO TRAINER ===== */
    startRadioScenario(index) {
        if (index >= DATA.radioScenarios.length) index = 0;
        const scenario = DATA.radioScenarios[index];
        this.radio = {
            scenario: scenario,
            scenarioIndex: index,
            lineIndex: 0,
            score: 0,
        };

        const scenEl = document.getElementById('radio-scenario');
        scenEl.innerHTML = `
            <div class="radio-scenario-title">${scenario.title} — ${scenario.titleTh}</div>
            <div class="radio-scenario-desc">${scenario.desc}<br>${scenario.descTh}</div>
        `;

        document.getElementById('radio-conversation').innerHTML = '';
        document.getElementById('radio-input-area').innerHTML = '';

        this.renderRadioLine();
    },

    renderRadioLine() {
        const scenario = this.radio.scenario;
        if (this.radio.lineIndex >= scenario.lines.length) {
            this.radioComplete();
            return;
        }

        const line = scenario.lines[this.radio.lineIndex];
        const convEl = document.getElementById('radio-conversation');
        const inputEl = document.getElementById('radio-input-area');

        if (line.speaker === 'npc') {
            // NPC line — just display and advance
            const lineEl = document.createElement('div');
            lineEl.className = 'radio-line npc';
            lineEl.innerHTML = `<strong>[${line.callsign}]</strong> ${line.text}`;
            convEl.appendChild(lineEl);
            this.radio.lineIndex++;

            // Speak it
            this.speakTerm(line.text);

            setTimeout(() => this.renderRadioLine(), 1500);
        } else {
            // Player line — show choices
            inputEl.innerHTML = `
                <div class="radio-prompt">${line.prompt}</div>
                <div class="radio-choices">
                    ${line.options.map((opt, i) => `
                        <button class="radio-choice" onclick="App.radioAnswer(this, ${i === line.options.indexOf(line.correct)}, '${line.correct.replace(/'/g, "\\'")}')">${opt}</button>
                    `).join('')}
                </div>
            `;
        }
    },

    radioAnswer(el, correct, correctText) {
        document.querySelectorAll('.radio-choice').forEach(c => {
            c.style.pointerEvents = 'none';
            if (c.textContent === correctText) c.classList.add('correct');
        });
        if (!correct) el.classList.add('incorrect');

        // Add the correct response to conversation
        const convEl = document.getElementById('radio-conversation');
        const lineEl = document.createElement('div');
        lineEl.className = 'radio-line player';
        lineEl.innerHTML = `<strong>[You/Bravo-2]</strong> ${correctText}`;
        convEl.appendChild(lineEl);

        if (correct) {
            this.radio.score++;
            this.addXP(10);
        }

        this.radio.lineIndex++;
        setTimeout(() => {
            document.getElementById('radio-input-area').innerHTML = '';
            this.renderRadioLine();
        }, 1200);
    },

    radioComplete() {
        State.data.radioScenariosCompleted++;
        State.save();
        this.addXP(30);

        const inputEl = document.getElementById('radio-input-area');
        const nextIdx = this.radio.scenarioIndex + 1;
        const hasNext = nextIdx < DATA.radioScenarios.length;

        inputEl.innerHTML = `
            <div class="nato-result success">
                <div>✓ Scenario Complete! / สถานการณ์สำเร็จ!</div>
                <div style="margin-top:8px;">
                    ${hasNext ? `<button class="btn btn-gold" onclick="App.startRadioScenario(${nextIdx})">NEXT SCENARIO / สถานการณ์ถัดไป</button>` : ''}
                    <button class="btn btn-outline" style="margin-top:8px;" onclick="App.startRadioScenario(0)">RESTART / เริ่มใหม่</button>
                </div>
            </div>
        `;
        this.checkAchievements();
    },

    /* ===== PROFILE ===== */
    renderProfile() {
        const rank = State.getRank();
        document.getElementById('profile-insignia').textContent = rank.icon;
        document.getElementById('profile-rank').textContent = rank.en;
        document.getElementById('profile-rank-th').textContent = rank.th;
        document.getElementById('profile-total-xp').textContent = State.data.xp;

        const achFull = document.getElementById('achievements-full');
        achFull.innerHTML = '';
        DATA.achievements.forEach(ach => {
            const unlocked = State.data.achievements.includes(ach.id);
            const row = document.createElement('div');
            row.className = 'achievement-row' + (unlocked ? ' unlocked' : '');
            row.innerHTML = `
                <div class="achievement-row-icon">${ach.icon}</div>
                <div class="achievement-row-info">
                    <div class="achievement-row-name">${ach.name} — ${ach.nameTh}</div>
                    <div class="achievement-row-desc">${ach.desc}</div>
                </div>
            `;
            achFull.appendChild(row);
        });
    },

    confirmReset() {
        if (confirm('Reset all progress? This cannot be undone.\nรีเซ็ตความก้าวหน้าทั้งหมด? ไม่สามารถย้อนกลับได้')) {
            State.reset();
            this.navigate('dashboard');
            this.updateHeader();
            this.showToast('Progress reset / รีเซ็ตแล้ว');
        }
    },

    /* ===== ACHIEVEMENTS ===== */
    checkAchievements(silent) {
        const d = State.data;

        const checks = [
            { id: 'first_steps', condition: () => Object.values(d.moduleProgress).some(mp => mp.flashcardsSeen.length >= 5) },
            { id: 'radio_op', condition: () => d.radioScenariosCompleted >= 1 },
            { id: 'alpha_warrior', condition: () => d.natoWordsCompleted >= 10 },
            { id: 'sharpshooter', condition: () => {
                return Object.values(d.moduleProgress).some(mp =>
                    mp.quizBest >= 100 || mp.matchingBest >= 100 || mp.fillblankBest >= 100 || mp.listenBest >= 100
                );
            }},
            { id: 'dedicated', condition: () => d.streak >= 3 },
            { id: 'scholar', condition: () => d.wordsLearned.length >= 50 },
            { id: 'tactician', condition: () => State.isModuleComplete('tactical') },
            { id: 'field_medic', condition: () => State.isModuleComplete('medical') },
            { id: 'commander', condition: () => {
                const rank = State.getRank();
                return RANKS.indexOf(rank) >= 6; // Second Lieutenant or higher
            }},
            { id: 'mission_complete', condition: () => {
                return DATA.modules.every(m => State.isModuleComplete(m.id));
            }},
        ];

        checks.forEach(({ id, condition }) => {
            if (!d.achievements.includes(id) && condition()) {
                if (State.unlockAchievement(id) && !silent) {
                    const ach = DATA.achievements.find(a => a.id === id);
                    if (ach) {
                        setTimeout(() => this.showAchievementModal(ach), 800);
                    }
                }
            }
        });
    },
};

// Boot
document.addEventListener('DOMContentLoaded', () => App.init());
