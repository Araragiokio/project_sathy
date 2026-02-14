/* =========================================
   MAIN JS with Supabase Auth (SAFE & ORDERED)
   ========================================= */

// CONFIGURATION
const SUPABASE_URL = 'https://ttcfwicwlogzmtaorcor.supabase.co';
const SUPABASE_ANON_KEY = 'eyJhbGciOiJIUzI1NiIsInR5cCI6IkpXVCJ9.eyJpc3MiOiJzdXBhYmFzZSIsInJlZiI6InR0Y2Z3aWN3bG9nem10YW9yY29yIiwicm9sZSI6ImFub24iLCJpYXQiOjE3NzAwODg0NjksImV4cCI6MjA4NTY2NDQ2OX0.sYI6SKZCihvlqxMYPBokw2q3qDP2PS7DqqrxmC3wIoc';

document.addEventListener('DOMContentLoaded', async () => {

    // 1. Initialize Supabase SAFELY inside DOMContentLoaded
    let supabase = null;
    if (window.supabase) {
        supabase = window.supabase.createClient(SUPABASE_URL, SUPABASE_ANON_KEY);
    } else {
        console.error('Supabase library not loaded. Check script tag.');
    }

    // 2. Identify Current Page
    const path = window.location.pathname;
    const isLoginPage = path.includes('login.html');
    const isRegisterPage = path.includes('register.html');
    const isAuthPage = isLoginPage || isRegisterPage;

    // ============================
    // THEME HANDLING
    // ============================
    const themeToggle = document.getElementById('theme-toggle');
    const body = document.body;
    const savedTheme = localStorage.getItem('theme');
    const systemPrefersDark = window.matchMedia('(prefers-color-scheme: dark)').matches;

    if (savedTheme === 'dark' || (!savedTheme && systemPrefersDark)) {
        body.classList.add('dark-mode');
        if (themeToggle) themeToggle.innerText = '☀️';
    }

    if (themeToggle) {
        themeToggle.addEventListener('click', () => {
            body.classList.toggle('dark-mode');
            const isDark = body.classList.contains('dark-mode');
            localStorage.setItem('theme', isDark ? 'dark' : 'light');
            themeToggle.innerText = isDark ? '☀️' : '🌙';
        });
    }

    // ============================
    // AUTHENTICATION LOGIC
    // ============================

    // ----------------------------
    // Handle LOGIN
    // ----------------------------
    const loginForm = document.getElementById('login-form');
    if (loginForm) {
        loginForm.addEventListener('submit', async (e) => {
            e.preventDefault();
            if (!supabase) { alert('System Error: Database not ready.'); return; }

            const btn = loginForm.querySelector('button');
            const email = document.getElementById('email').value;
            const password = document.getElementById('password').value;
            const originalText = btn.innerText;

            btn.innerText = 'Signing in...';
            btn.disabled = true;

            try {
                const { error } = await supabase.auth.signInWithPassword({
                    email: email,
                    password: password
                });

                if (error) throw error;

                window.location.href = 'index.html';

            } catch (error) {
                console.error('Login Error:', error);
                alert('Login Failed: ' + error.message);
                btn.innerText = originalText;
                btn.disabled = false;
            }
        });
    }

    // ----------------------------
    // Handle REGISTER
    // ----------------------------
    const registerForm = document.getElementById('register-form');
    if (registerForm) {
        registerForm.addEventListener('submit', async (e) => {
            e.preventDefault();
            if (!supabase) { alert('System Error: Database not ready.'); return; }

            const btn = registerForm.querySelector('button');
            const email = document.getElementById('email').value;
            const password = document.getElementById('password').value;
            const username = document.getElementById('username')?.value || '';
            const originalText = btn.innerText;

            btn.innerText = 'Creating Account...';
            btn.disabled = true;

            try {
                const { error } = await supabase.auth.signUp({
                    email: email,
                    password: password,
                    options: { data: { username: username } }
                });

                if (error) throw error;

                alert('Registration successful! Please check your email and login.');
                window.location.href = 'login.html';

            } catch (error) {
                console.error('Registration Error:', error);
                alert('Registration Error: ' + error.message);
                btn.innerText = originalText;
                btn.disabled = false;
            }
        });
    }

    // ----------------------------
    // SESSION CHECK (Protected Pages Only)
    // ----------------------------
    // Critical Fix: Only check session if we are NOT on an auth page
    if (!isAuthPage) {
        if (supabase) {
            const { data: { session } } = await supabase.auth.getSession();

            if (!session) {
                // Not logged in -> Redirect to login
                window.location.href = 'login.html';
            } else {
                // Logged in -> Ensure Logout Button exists
                const navRight = document.querySelector('.nav-right');
                if (navRight && !document.querySelector('.logout-btn')) {
                    const logoutBtn = document.createElement('div');
                    logoutBtn.className = 'nav-icon logout-btn';
                    logoutBtn.title = 'Logout';
                    logoutBtn.innerHTML = '🚪';
                    logoutBtn.onclick = async () => {
                        if (confirm('Logout?')) {
                            await supabase.auth.signOut();
                            window.location.href = 'login.html';
                        }
                    };
                    navRight.appendChild(logoutBtn);
                }
            }
        }
    }

    // ============================
    // APP INTERACTIVITY (Mock Logic)
    // ============================

    // List Project Form
    // ============================
// REAL: List Project → Supabase
// ============================
const listProjectForm = document.querySelector('#list-project-form');

if (listProjectForm) {
  listProjectForm.addEventListener('submit', async (e) => {
    e.preventDefault();
    if (!supabase) {
      alert('Database not ready');
      return;
    }

    const btn = listProjectForm.querySelector('.btn-primary');
    const originalText = btn.innerText;
    btn.innerText = 'Listing...';
    btn.disabled = true;

    // 1️⃣ Form values
    const title = document.getElementById('p-title').value.trim();
    const description = document.getElementById('p-desc').value.trim();
    const teamSize = document.getElementById('p-size').value;

    if (!title || !description) {
      alert('Please fill all fields');
      btn.innerText = originalText;
      btn.disabled = false;
      return;
    }

    try {
      // 2️⃣ Logged-in user
      const { data: { user } } = await supabase.auth.getUser();
      if (!user) throw new Error('User not logged in');

      // 3️⃣ Insert into projects table
      const { error } = await supabase
        .from('projects')
        .insert({
          title: title,
          description: description,
          team_size: teamSize,
          created_by: user.id
        });

      if (error) throw error;

      alert('Project listed successfully!');
      window.location.href = 'index.html';

    } catch (error) {
      console.error('Project Insert Error:', error);
      alert(error.message);
      btn.innerText = originalText;
      btn.disabled = false;
    }
  });
}

    // Apply Buttons
    document.querySelectorAll('.apply-btn').forEach(btn => {
        btn.addEventListener('click', (e) => {
            e.preventDefault();
            if (btn.innerText === 'Applied') return;
            btn.innerText = 'Applied';
            btn.style.background = '#10b981';
            btn.disabled = true;
        });
    });

    // Chat Placeholder
    const chatInput = document.querySelector('.chat-placeholder-input');
    if (chatInput) {
        chatInput.addEventListener('keypress', (e) => {
            if (e.key === 'Enter') {
                alert('This is a demo chat interface.');
                chatInput.value = '';
            }
        })
    }
});
