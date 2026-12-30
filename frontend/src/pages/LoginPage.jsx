import React, { useEffect, useState } from 'react';

const UserIcon = () => (
    <svg
        viewBox="0 0 24 24"
        fill="currentColor"
        className="w-4 h-4 text-[#C84B31] shrink-0"
        aria-hidden="true"
    >
        <path d="M12 12a4.5 4.5 0 1 0-4.5-4.5A4.5 4.5 0 0 0 12 12Zm0 2.25c-4.14 0-7.5 2.13-7.5 4.75V20.5a1 1 0 0 0 1 1h13a1 1 0 0 0 1-1V19c0-2.62-3.36-4.75-7.5-4.75Z" />
    </svg>
);

const EyeIcon = () => (
    <svg
        viewBox="0 0 24 24"
        fill="none"
        stroke="currentColor"
        strokeWidth="2"
        strokeLinecap="round"
        strokeLinejoin="round"
        className="w-4 h-4 text-[#C84B31] shrink-0"
        aria-hidden="true"
    >
        <path d="M2.062 12.348a1 1 0 0 1 0-.696 10.75 10.75 0 0 1 19.876 0 1 1 0 0 1 0 .696 10.75 10.75 0 0 1-19.876 0" />
        <circle cx="12" cy="12" r="3" />
    </svg>
);

const EyeOffIcon = () => (
    <svg
        viewBox="0 0 24 24"
        fill="none"
        stroke="currentColor"
        strokeWidth="2"
        strokeLinecap="round"
        strokeLinejoin="round"
        className="w-4 h-4 text-[#C84B31] shrink-0"
        aria-hidden="true"
    >
        <path d="M10.733 5.076a10.744 10.744 0 0 1 11.205 6.575 1 1 0 0 1 0 .696 10.747 10.747 0 0 1-1.444 2.49" />
        <path d="M14.084 14.158a3 3 0 0 1-4.242-4.242" />
        <path d="M17.479 17.499a10.75 10.75 0 0 1-15.417-5.151 1 1 0 0 1 0-.696 10.75 10.75 0 0 1 4.446-5.143" />
        <path d="m2 2 20 20" />
    </svg>
);

const MailIcon = () => (
    <svg
        viewBox="0 0 24 24"
        fill="currentColor"
        className="w-4 h-4 text-[#C84B31] shrink-0"
        aria-hidden="true"
    >
        <path d="M4 6a2 2 0 0 0-2 2v8a2 2 0 0 0 2 2h16a2 2 0 0 0 2-2V8a2 2 0 0 0-2-2H4Zm0 2h16l-8 5-8-5Zm0 8V10.2l7.4 4.63a1 1 0 0 0 1.2 0L20 10.2V16H4Z" />
    </svg>
);

const REMEMBER_KEY = 'stockflow_remembered_username';

export const LoginPage = ({ apiRequest, onSuccess, onAuthenticated }) => {
    const savedUsername = (() => {
        try {
            return localStorage.getItem(REMEMBER_KEY) || '';
        } catch {
            return '';
        }
    })();

    // 'login' | 'register' | 'forgot' | 'reset'
    const [mode, setMode] = useState('login');
    const [showLoginPassword, setShowLoginPassword] = useState(false);
    const [showRegisterPassword, setShowRegisterPassword] = useState(false);
    const [showNewPassword, setShowNewPassword] = useState(false);
    const [rememberMe, setRememberMe] = useState(Boolean(savedUsername));

    const [forgotEmail, setForgotEmail] = useState('');
    const [resetForm, setResetForm] = useState({
        uid: '',
        token: '',
        new_password: '',
        confirm_password: '',
    });

    const [loginForm, setLoginForm] = useState({
        username: savedUsername,
        password: '',
    });
    const [registerForm, setRegisterForm] = useState({
        full_name: '',
        email: '',
        password: '',
    });

    const [error, setError] = useState('');
    const [notice, setNotice] = useState('');
    const [loading, setLoading] = useState(false);

    useEffect(() => {
        const params = new URLSearchParams(window.location.search);
        const uid = params.get('uid') || params.get('reset_uid') || '';
        const token = params.get('token') || params.get('reset_token') || '';
        if (uid && token) {
            setResetForm((prev) => ({ ...prev, uid, token }));
            setMode('reset');
            try {
                const url = new URL(window.location.href);
                ['uid', 'reset_uid', 'token', 'reset_token'].forEach((k) =>
                    url.searchParams.delete(k)
                );
                window.history.replaceState({}, '', url.toString());
            } catch {
                // Ignorer si l'historique est indisponible
            }
        }
    }, []);

    const notifyAuth = (data) => {
        if (typeof onSuccess === 'function') {
            onSuccess(data);
        }
        if (typeof onAuthenticated === 'function') {
            onAuthenticated(data);
        }
    };

    const switchMode = (nextMode) => {
        setMode(nextMode);
        setError('');
        setNotice('');
        setShowLoginPassword(false);
        setShowRegisterPassword(false);
        setShowNewPassword(false);
    };

    const handleOpenForgot = () => {
        if (!forgotEmail && loginForm.username.includes('@')) {
            setForgotEmail(loginForm.username.trim());
        }
        switchMode('forgot');
    };

    const handleForgotSubmit = async (e) => {
        e.preventDefault();
        const trimmedEmail = forgotEmail.trim();
        if (!trimmedEmail) return;

        setError('');
        setNotice('');
        setLoading(true);

        try {
            const res = await apiRequest('/auth/password-reset/', {
                method: 'POST',
                body: JSON.stringify({ email: trimmedEmail }),
            });
            setNotice(
                res?.detail ||
                    'Si un compte correspond à cet e-mail, un lien de réinitialisation vient d’être envoyé.'
            );
        } catch (err) {
            setError(
                err?.message ||
                    'Impossible d’envoyer la demande de réinitialisation pour le moment.'
            );
        } finally {
            setLoading(false);
        }
    };

    const handleResetSubmit = async (e) => {
        e.preventDefault();
        setError('');
        setNotice('');

        const uid = resetForm.uid.trim();
        const token = resetForm.token.trim();
        const newPassword = resetForm.new_password;

        if (!uid || !token) {
            setError(
                'Lien de réinitialisation manquant ou expiré. Demandez un nouvel e-mail.'
            );
            return;
        }
        if (newPassword.length < 8) {
            setError('Le nouveau mot de passe doit contenir au moins 8 caractères.');
            return;
        }
        if (newPassword !== resetForm.confirm_password) {
            setError('La confirmation ne correspond pas au nouveau mot de passe.');
            return;
        }

        setLoading(true);
        try {
            const res = await apiRequest('/auth/password-reset/confirm/', {
                method: 'POST',
                body: JSON.stringify({
                    uid,
                    token,
                    new_password: newPassword,
                }),
            });

            setLoginForm((prev) => ({ ...prev, password: '' }));
            setResetForm({
                uid: '',
                token: '',
                new_password: '',
                confirm_password: '',
            });

            setNotice(
                res?.detail ||
                    'Votre mot de passe a été réinitialisé. Vous pouvez maintenant vous connecter.'
            );
            setMode('login');
        } catch (err) {
            setError(err?.message || 'Lien invalide ou expiré.');
        } finally {
            setLoading(false);
        }
    };

    const handleLoginSubmit = async (e) => {
        e.preventDefault();
        setError('');
        setNotice('');
        setLoading(true);

        const trimmedUsername = loginForm.username.trim();

        try {
            const data = await apiRequest('/auth/login/', {
                method: 'POST',
                body: JSON.stringify({
                    username: trimmedUsername,
                    password: loginForm.password,
                }),
            });

            try {
                if (rememberMe) {
                    localStorage.setItem(REMEMBER_KEY, trimmedUsername);
                } else {
                    localStorage.removeItem(REMEMBER_KEY);
                }
            } catch {
                // Ignorer si le stockage local est indisponible
            }

            notifyAuth(data);
        } catch (err) {
            setError(err?.message || 'Identifiants invalides.');
        } finally {
            setLoading(false);
        }
    };

    const handleRegisterSubmit = async (e) => {
        e.preventDefault();
        setError('');
        setNotice('');

        const fullName = registerForm.full_name.trim();
        const email = registerForm.email.trim();
        const password = registerForm.password;

        if (!fullName || !email || password.length < 8) {
            setError(
                'Renseignez votre nom, votre e-mail et un mot de passe (8 caractères minimum).'
            );
            return;
        }

        setLoading(true);
        try {
            const data = await apiRequest('/auth/register/', {
                method: 'POST',
                body: JSON.stringify({
                    full_name: fullName,
                    email,
                    password,
                }),
            });
            notifyAuth(data);
        } catch (err) {
            setError(err?.message || 'Impossible de créer le compte pour le moment.');
        } finally {
            setLoading(false);
        }
    };

    const hasResetCredentials = Boolean(resetForm.uid.trim() && resetForm.token.trim());

    const inputClass =
        'w-full rounded-full bg-[#FBF8F4] border border-[#1B1116]/15 pl-5 pr-11 py-3 text-sm text-[#1B1116] placeholder:text-[#1B1116]/50 focus:outline-none focus:border-[#C84B31] focus:bg-white transition';

    const compactInputClass =
        'w-full rounded-full bg-[#FBF8F4] border border-[#1B1116]/15 px-4 py-2.5 text-sm text-[#1B1116] placeholder:text-[#1B1116]/50 focus:outline-none focus:border-[#C84B31] focus:bg-white transition';

    const subtitleText = {
        login: 'Connectez-vous pour accéder à votre espace.',
        register: 'Inscrivez-vous pour accéder à StockFlow.',
        forgot: 'Saisissez votre e-mail pour recevoir un lien de réinitialisation.',
        reset: hasResetCredentials
            ? 'Définissez votre nouveau mot de passe.'
            : 'Ouvrez le lien reçu par e-mail pour définir un nouveau mot de passe.',
    }[mode];

    return (
        <div className="min-h-screen bg-[#FBF8F4] text-[#1B1116] flex items-center justify-center p-4">
            <div className="w-full max-w-md bg-white rounded-3xl border border-[#1B1116]/10 px-7 py-9 sm:px-9 sm:py-10 shadow-sm space-y-6">
                <div className="text-center space-y-1.5">
                    <h1 className="text-4xl sm:text-5xl font-bold tracking-tight text-[#C84B31]">
                        StockFlow
                    </h1>
                    <p className="text-sm text-[#1B1116]/65">{subtitleText}</p>
                </div>

                {error && (
                    <div
                        role="alert"
                        className="px-4 py-3 rounded-2xl text-sm font-medium bg-[#C84B31]/12 border border-[#C84B31]/25 text-[#C84B31]"
                    >
                        {error}
                    </div>
                )}

                {notice && (
                    <div
                        role="status"
                        className="px-4 py-3 rounded-2xl text-sm font-medium bg-emerald-100/90 border border-emerald-200 text-emerald-900"
                    >
                        {notice}
                    </div>
                )}

                {mode === 'login' && (
                    <form onSubmit={handleLoginSubmit} className="space-y-4">
                        <div className="relative">
                            <label htmlFor="login-username" className="sr-only">
                                Identifiant ou e-mail
                            </label>
                            <input
                                id="login-username"
                                type="text"
                                required
                                autoComplete="username"
                                value={loginForm.username}
                                onChange={(e) =>
                                    setLoginForm((prev) => ({ ...prev, username: e.target.value }))
                                }
                                placeholder="Identifiant ou e-mail"
                                className={inputClass}
                            />
                            <span className="pointer-events-none absolute right-4 top-1/2 -translate-y-1/2">
                                <UserIcon />
                            </span>
                        </div>

                        <div className="relative">
                            <label htmlFor="login-password" className="sr-only">
                                Mot de passe
                            </label>
                            <input
                                id="login-password"
                                type={showLoginPassword ? 'text' : 'password'}
                                required
                                autoComplete="current-password"
                                value={loginForm.password}
                                onChange={(e) =>
                                    setLoginForm((prev) => ({ ...prev, password: e.target.value }))
                                }
                                placeholder="Mot de passe"
                                className={inputClass}
                            />
                            <button
                                type="button"
                                onClick={() => setShowLoginPassword((prev) => !prev)}
                                aria-label={
                                    showLoginPassword
                                        ? 'Masquer le mot de passe'
                                        : 'Afficher le mot de passe'
                                }
                                aria-pressed={showLoginPassword}
                                className="absolute right-3 top-1/2 -translate-y-1/2 p-1 rounded-full hover:bg-[#1B1116]/5 transition cursor-pointer"
                            >
                                {showLoginPassword ? <EyeOffIcon /> : <EyeIcon />}
                            </button>
                        </div>

                        <div className="flex items-center justify-between gap-2 text-xs sm:text-sm px-1">
                            <label className="inline-flex items-center gap-2 text-[#1B1116]/75 cursor-pointer select-none">
                                <input
                                    type="checkbox"
                                    checked={rememberMe}
                                    onChange={(e) => setRememberMe(e.target.checked)}
                                    className="w-4 h-4 rounded accent-[#C84B31] cursor-pointer"
                                />
                                <span>Se souvenir de moi</span>
                            </label>

                            <button
                                type="button"
                                onClick={handleOpenForgot}
                                className="font-medium text-[#C84B31] hover:underline underline-offset-2 cursor-pointer"
                            >
                                Mot de passe oublié ?
                            </button>
                        </div>

                        <button
                            type="submit"
                            disabled={loading}
                            className="w-full py-3 mt-1 rounded-full bg-[#C84B31] text-[#FBF8F4] text-sm font-semibold hover:opacity-95 disabled:opacity-50 transition cursor-pointer"
                        >
                            {loading ? 'Connexion...' : 'Se connecter'}
                        </button>

                        <p className="pt-1 text-center text-sm text-[#1B1116]/65">
                            Vous n&apos;avez pas de compte ?{' '}
                            <button
                                type="button"
                                onClick={() => switchMode('register')}
                                className="font-semibold text-[#C84B31] hover:underline underline-offset-2 cursor-pointer"
                            >
                                Créer un compte
                            </button>
                        </p>
                    </form>
                )}

                {mode === 'forgot' && (
                    <form onSubmit={handleForgotSubmit} className="space-y-4">
                        <div className="relative">
                            <label htmlFor="forgot-email" className="sr-only">
                                Adresse e-mail
                            </label>
                            <input
                                id="forgot-email"
                                type="email"
                                required
                                autoFocus
                                autoComplete="email"
                                value={forgotEmail}
                                onChange={(e) => setForgotEmail(e.target.value)}
                                placeholder="Adresse e-mail"
                                className={inputClass}
                            />
                            <span className="pointer-events-none absolute right-4 top-1/2 -translate-y-1/2">
                                <MailIcon />
                            </span>
                        </div>

                        <button
                            type="submit"
                            disabled={loading}
                            className="w-full py-3 rounded-full bg-[#C84B31] text-[#FBF8F4] text-sm font-semibold hover:opacity-95 disabled:opacity-50 transition cursor-pointer"
                        >
                            {loading ? 'Envoi...' : 'Envoyer le lien'}
                        </button>

                        <div className="flex items-center justify-center pt-1 text-xs sm:text-sm px-1">
                            <button
                                type="button"
                                onClick={() => switchMode('login')}
                                className="font-medium text-[#1B1116]/70 hover:text-[#1B1116] cursor-pointer"
                            >
                                Retour à la connexion
                            </button>
                        </div>
                    </form>
                )}

                {mode === 'reset' && (
                    <form onSubmit={handleResetSubmit} className="space-y-3.5">
                        {!hasResetCredentials ? (
                            <div className="space-y-3 text-center">
                                <p className="text-sm text-[#1B1116]/70">
                                    Aucun lien de réinitialisation valide n&apos;a été détecté.
                                </p>
                                <button
                                    type="button"
                                    onClick={handleOpenForgot}
                                    className="w-full py-3 rounded-full bg-[#C84B31] text-[#FBF8F4] text-sm font-semibold hover:opacity-95 transition cursor-pointer"
                                >
                                    Demander un nouveau lien
                                </button>
                            </div>
                        ) : (
                            <>
                                <div className="relative">
                                    <label htmlFor="reset-new-password" className="sr-only">
                                        Nouveau mot de passe
                                    </label>
                                    <input
                                        id="reset-new-password"
                                        type={showNewPassword ? 'text' : 'password'}
                                        required
                                        minLength={8}
                                        autoComplete="new-password"
                                        value={resetForm.new_password}
                                        onChange={(e) =>
                                            setResetForm((prev) => ({
                                                ...prev,
                                                new_password: e.target.value,
                                            }))
                                        }
                                        placeholder="Nouveau mot de passe (8 car. min.)"
                                        className={inputClass}
                                    />
                                    <button
                                        type="button"
                                        onClick={() => setShowNewPassword((prev) => !prev)}
                                        aria-label={
                                            showNewPassword
                                                ? 'Masquer le mot de passe'
                                                : 'Afficher le mot de passe'
                                        }
                                        aria-pressed={showNewPassword}
                                        className="absolute right-3 top-1/2 -translate-y-1/2 p-1 rounded-full hover:bg-[#1B1116]/5 transition cursor-pointer"
                                    >
                                        {showNewPassword ? <EyeOffIcon /> : <EyeIcon />}
                                    </button>
                                </div>

                                <div>
                                    <label htmlFor="reset-confirm-password" className="sr-only">
                                        Confirmer le mot de passe
                                    </label>
                                    <input
                                        id="reset-confirm-password"
                                        type={showNewPassword ? 'text' : 'password'}
                                        required
                                        minLength={8}
                                        autoComplete="new-password"
                                        value={resetForm.confirm_password}
                                        onChange={(e) =>
                                            setResetForm((prev) => ({
                                                ...prev,
                                                confirm_password: e.target.value,
                                            }))
                                        }
                                        placeholder="Confirmer le mot de passe"
                                        className={compactInputClass}
                                    />
                                </div>

                                <button
                                    type="submit"
                                    disabled={loading}
                                    className="w-full py-3 rounded-full bg-[#C84B31] text-[#FBF8F4] text-sm font-semibold hover:opacity-95 disabled:opacity-50 transition cursor-pointer"
                                >
                                    {loading ? 'Validation...' : 'Réinitialiser le mot de passe'}
                                </button>
                            </>
                        )}

                        <p className="pt-1 text-center text-sm text-[#1B1116]/65">
                            <button
                                type="button"
                                onClick={() => switchMode('login')}
                                className="font-semibold text-[#C84B31] hover:underline underline-offset-2 cursor-pointer"
                            >
                                Retour à la connexion
                            </button>
                        </p>
                    </form>
                )}

                {mode === 'register' && (
                    <form onSubmit={handleRegisterSubmit} className="space-y-4">
                        <div className="relative">
                            <label htmlFor="register-fullname" className="sr-only">
                                Nom complet
                            </label>
                            <input
                                id="register-fullname"
                                type="text"
                                required
                                autoComplete="name"
                                value={registerForm.full_name}
                                onChange={(e) =>
                                    setRegisterForm((prev) => ({
                                        ...prev,
                                        full_name: e.target.value,
                                    }))
                                }
                                placeholder="Nom complet"
                                className={inputClass}
                            />
                            <span className="pointer-events-none absolute right-4 top-1/2 -translate-y-1/2">
                                <UserIcon />
                            </span>
                        </div>

                        <div className="relative">
                            <label htmlFor="register-email" className="sr-only">
                                Adresse e-mail
                            </label>
                            <input
                                id="register-email"
                                type="email"
                                required
                                autoComplete="email"
                                value={registerForm.email}
                                onChange={(e) =>
                                    setRegisterForm((prev) => ({ ...prev, email: e.target.value }))
                                }
                                placeholder="Adresse e-mail"
                                className={inputClass}
                            />
                            <span className="pointer-events-none absolute right-4 top-1/2 -translate-y-1/2">
                                <MailIcon />
                            </span>
                        </div>

                        <div className="relative">
                            <label htmlFor="register-password" className="sr-only">
                                Mot de passe
                            </label>
                            <input
                                id="register-password"
                                type={showRegisterPassword ? 'text' : 'password'}
                                required
                                minLength={8}
                                autoComplete="new-password"
                                value={registerForm.password}
                                onChange={(e) =>
                                    setRegisterForm((prev) => ({ ...prev, password: e.target.value }))
                                }
                                placeholder="Mot de passe (8 caractères min.)"
                                className={inputClass}
                            />
                            <button
                                type="button"
                                onClick={() => setShowRegisterPassword((prev) => !prev)}
                                aria-label={
                                    showRegisterPassword
                                        ? 'Masquer le mot de passe'
                                        : 'Afficher le mot de passe'
                                }
                                aria-pressed={showRegisterPassword}
                                className="absolute right-3 top-1/2 -translate-y-1/2 p-1 rounded-full hover:bg-[#1B1116]/5 transition cursor-pointer"
                            >
                                {showRegisterPassword ? <EyeOffIcon /> : <EyeIcon />}
                            </button>
                        </div>

                        <button
                            type="submit"
                            disabled={loading}
                            className="w-full py-3 mt-1 rounded-full bg-[#C84B31] text-[#FBF8F4] text-sm font-semibold hover:opacity-95 disabled:opacity-50 transition cursor-pointer"
                        >
                            {loading ? 'Création du compte...' : 'Créer mon compte'}
                        </button>

                        <p className="pt-1 text-center text-sm text-[#1B1116]/65">
                            Déjà inscrit ?{' '}
                            <button
                                type="button"
                                onClick={() => switchMode('login')}
                                className="font-semibold text-[#C84B31] hover:underline underline-offset-2 cursor-pointer"
                            >
                                Se connecter
                            </button>
                        </p>
                    </form>
                )}
            </div>
        </div>
    );
};