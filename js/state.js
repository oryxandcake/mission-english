/* === STATE MANAGEMENT === */
const STATE_KEY = 'missionEnglish_state';

const RANKS = [
    { xp: 0,    en: 'Recruit',           th: 'พลทหาร (นักเรียน)', icon: '🔰' },
    { xp: 100,  en: 'Private',           th: 'พลทหาร',           icon: '🪖' },
    { xp: 300,  en: 'Corporal',          th: 'สิบตรี',            icon: '⬆' },
    { xp: 600,  en: 'Sergeant',          th: 'สิบเอก',            icon: '⬆⬆' },
    { xp: 1000, en: 'Staff Sergeant',    th: 'จ่าสิบตรี',         icon: '🎖' },
    { xp: 1500, en: 'Sergeant Major',    th: 'จ่าสิบเอก',         icon: '🎖🎖' },
    { xp: 2200, en: 'Second Lieutenant', th: 'ร้อยตรี',           icon: '⭐' },
    { xp: 3000, en: 'First Lieutenant',  th: 'ร้อยเอก',           icon: '⭐⭐' },
    { xp: 4000, en: 'Captain',           th: 'ร้อยเอก (พิเศษ)',   icon: '⭐⭐⭐' },
    { xp: 5500, en: 'Major',             th: 'พันตรี',            icon: '🌟' },
];

const State = {
    data: null,

    defaults() {
        return {
            xp: 0,
            wordsLearned: [],      // array of term ids
            quizzesPassed: [],     // array of {moduleId, mode, score, date}
            moduleProgress: {},    // {moduleId: {flashcardsSeen: [], quizBest: 0, ...}}
            achievements: [],      // array of achievement ids
            streak: 0,
            lastActiveDate: null,
            natoWordsCompleted: 0,
            radioScenariosCompleted: 0,
            totalCorrectAnswers: 0,
        };
    },

    init() {
        const saved = localStorage.getItem(STATE_KEY);
        if (saved) {
            try {
                this.data = { ...this.defaults(), ...JSON.parse(saved) };
            } catch (e) {
                this.data = this.defaults();
            }
        } else {
            this.data = this.defaults();
        }
        this.updateStreak();
        this.save();
    },

    save() {
        localStorage.setItem(STATE_KEY, JSON.stringify(this.data));
    },

    reset() {
        this.data = this.defaults();
        this.save();
    },

    updateStreak() {
        const today = new Date().toISOString().slice(0, 10);
        const last = this.data.lastActiveDate;
        if (!last) {
            this.data.streak = 0;
        } else if (last === today) {
            // same day, keep streak
        } else {
            const lastDate = new Date(last);
            const todayDate = new Date(today);
            const diff = (todayDate - lastDate) / (1000 * 60 * 60 * 24);
            if (diff === 1) {
                this.data.streak++;
            } else if (diff > 1) {
                this.data.streak = 0;
            }
        }
        this.data.lastActiveDate = today;
    },

    addXP(amount) {
        const oldRank = this.getRank();
        this.data.xp += amount;
        this.save();
        const newRank = this.getRank();
        if (newRank.en !== oldRank.en) {
            return newRank; // rank up!
        }
        return null;
    },

    getRank() {
        let rank = RANKS[0];
        for (const r of RANKS) {
            if (this.data.xp >= r.xp) rank = r;
        }
        return rank;
    },

    getNextRank() {
        const current = this.getRank();
        const idx = RANKS.indexOf(current);
        return idx < RANKS.length - 1 ? RANKS[idx + 1] : null;
    },

    getRankProgress() {
        const current = this.getRank();
        const next = this.getNextRank();
        if (!next) return { pct: 100, current: this.data.xp, needed: current.xp, label: 'MAX RANK' };
        const progress = this.data.xp - current.xp;
        const range = next.xp - current.xp;
        return {
            pct: Math.min(100, (progress / range) * 100),
            current: progress,
            needed: range,
            label: `${progress} / ${range} XP to ${next.en}`
        };
    },

    markWordLearned(termId) {
        if (!this.data.wordsLearned.includes(termId)) {
            this.data.wordsLearned.push(termId);
            this.save();
        }
    },

    getModuleProgress(moduleId) {
        if (!this.data.moduleProgress[moduleId]) {
            this.data.moduleProgress[moduleId] = {
                flashcardsSeen: [],
                quizBest: 0,
                matchingBest: 0,
                fillblankBest: 0,
                listenBest: 0,
            };
        }
        return this.data.moduleProgress[moduleId];
    },

    recordQuizResult(moduleId, mode, score, total) {
        const pct = Math.round((score / total) * 100);
        const mp = this.getModuleProgress(moduleId);
        const key = mode + 'Best';
        if (mp[key] !== undefined && pct > mp[key]) {
            mp[key] = pct;
        }
        if (pct >= 80) {
            const entry = moduleId + '_' + mode;
            if (!this.data.quizzesPassed.includes(entry)) {
                this.data.quizzesPassed.push(entry);
            }
        }
        this.save();
    },

    getModuleCompletionPct(moduleId) {
        const mp = this.getModuleProgress(moduleId);
        const mod = DATA.modules.find(m => m.id === moduleId);
        if (!mod) return 0;
        const totalTerms = mod.terms.length;
        const seen = mp.flashcardsSeen.length;
        const seenPct = totalTerms > 0 ? (seen / totalTerms) * 100 : 0;
        const quizPct = mp.quizBest || 0;
        return Math.round((seenPct * 0.4 + quizPct * 0.6));
    },

    isModuleComplete(moduleId) {
        return this.getModuleCompletionPct(moduleId) >= 80;
    },

    unlockAchievement(id) {
        if (!this.data.achievements.includes(id)) {
            this.data.achievements.push(id);
            this.save();
            return true;
        }
        return false;
    },
};
