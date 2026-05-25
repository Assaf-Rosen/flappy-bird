const AuthManager = {
  USERS_KEY: 'flappybird_users',
  SESSION_KEY: 'flappybird_session',

  _getUsers() {
    try {
      return JSON.parse(localStorage.getItem(this.USERS_KEY)) || {};
    } catch {
      return {};
    }
  },

  _saveUsers(users) {
    localStorage.setItem(this.USERS_KEY, JSON.stringify(users));
  },

  _getSession() {
    try {
      return JSON.parse(localStorage.getItem(this.SESSION_KEY));
    } catch {
      return null;
    }
  },

  _saveSession(session) {
    localStorage.setItem(this.SESSION_KEY, JSON.stringify(session));
  },

  init() {
    const session = this._getSession();
    if (session && session.username) {
      const users = this._getUsers();
      if (users[session.username]) {
        return session.username;
      }
    }
    this.logout();
    return null;
  },

  register(username, password) {
    username = (username || '').trim();
    if (username.length < 2 || username.length > 15) {
      return { ok: false, error: 'שם משתמש חייב להיות בין 2 ל-15 תווים' };
    }
    if (!password || password.length < 4) {
      return { ok: false, error: 'סיסמה חייבת להיות לפחות 4 תווים' };
    }
    const users = this._getUsers();
    if (users[username]) {
      return { ok: false, error: 'שם משתמש כבר קיים' };
    }
    users[username] = {
      password: btoa(unescape(encodeURIComponent(password))),
      bestScore: 0,
      totalGames: 0
    };
    this._saveUsers(users);
    this._saveSession({ username, loggedInAt: Date.now() });
    return { ok: true };
  },

  login(username, password) {
    username = (username || '').trim();
    if (!username) {
      return { ok: false, error: 'יש להזין שם משתמש' };
    }
    if (!password) {
      return { ok: false, error: 'יש להזין סיסמה' };
    }
    const users = this._getUsers();
    if (!users[username]) {
      return { ok: false, error: 'שם משתמש לא נמצא' };
    }
    const encoded = btoa(unescape(encodeURIComponent(password)));
    if (users[username].password !== encoded) {
      return { ok: false, error: 'סיסמה שגויה' };
    }
    this._saveSession({ username, loggedInAt: Date.now() });
    return { ok: true };
  },

  logout() {
    localStorage.removeItem(this.SESSION_KEY);
  },

  getCurrentUser() {
    const session = this._getSession();
    return session ? session.username : null;
  },

  isLoggedIn() {
    return this.getCurrentUser() !== null;
  },

  updateScore(score) {
    const username = this.getCurrentUser();
    if (!username) return { newBest: false };
    const users = this._getUsers();
    if (!users[username]) return { newBest: false };
    users[username].totalGames++;
    let newBest = false;
    if (score > users[username].bestScore) {
      users[username].bestScore = score;
      newBest = true;
    }
    this._saveUsers(users);
    return { newBest };
  },

  getBestScore() {
    const username = this.getCurrentUser();
    if (!username) return 0;
    const users = this._getUsers();
    return users[username] ? users[username].bestScore : 0;
  },

  getLeaderboard() {
    const users = this._getUsers();
    return Object.entries(users)
      .map(([username, data]) => ({ username, bestScore: data.bestScore }))
      .filter(entry => entry.bestScore > 0)
      .sort((a, b) => b.bestScore - a.bestScore)
      .slice(0, 10);
  }
};
