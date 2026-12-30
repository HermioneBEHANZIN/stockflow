import React, { useState } from 'react';

export const ActivateAccountPage = ({ apiRequest, onBackToLogin }) => {
    const params = new URLSearchParams(window.location.search);
    const token = params.get('token') || '';
    const [password, setPassword] = useState('');
    const [confirm, setConfirm] = useState('');
    const [statusMsg, setStatusMsg] = useState(null);
    const [submitting, setSubmitting] = useState(false);

    const handleSubmit = async (e) => {
        e.preventDefault();
        if (password !== confirm) {
            setStatusMsg({ type: 'error', text: 'Les mots de passe ne correspondent pas.' });
            return;
        }
        setSubmitting(true);
        setStatusMsg(null);
        try {
            const data = await apiRequest('/auth/activate/', {
                method: 'POST',
                body: JSON.stringify({ token, password }),
            });
            setStatusMsg({
                type: 'success',
                text: `${data.detail} (${data.company} · ${data.role})`,
            });
        } catch (err) {
            setStatusMsg({ type: 'error', text: err.message || 'Activation impossible.' });
        } finally {
            setSubmitting(false);
        }
    };

    return (
        <div className="min-h-screen flex items-center justify-center p-6 bg-[#FBF8F4]">
            <form
                onSubmit={handleSubmit}
                className="w-full max-w-md bg-white p-6 rounded-2xl border border-[#1B1116]/10 shadow-sm flex flex-col gap-4"
            >
                <h1 className="text-lg font-bold">Activer mon compte StockFlow</h1>
                {!token && (
                    <p className="text-sm text-[#C84B31]">
                        Jeton d&apos;invitation absent dans l&apos;URL.
                    </p>
                )}
                {statusMsg && (
                    <div
                        className={`px-3.5 py-2.5 rounded-lg text-sm ${
                            statusMsg.type === 'success'
                                ? 'bg-emerald-100 text-emerald-900'
                                : 'bg-[#C84B31]/15 text-[#C84B31]'
                        }`}
                    >
                        {statusMsg.text}
                    </div>
                )}
                <input
                    type="password"
                    required
                    minLength={8}
                    value={password}
                    onChange={(e) => setPassword(e.target.value)}
                    placeholder="Choisir un mot de passe (8+ caractères)"
                    className="border border-[#1B1116]/20 rounded-lg px-3.5 py-2 text-sm"
                />
                <input
                    type="password"
                    required
                    minLength={8}
                    value={confirm}
                    onChange={(e) => setConfirm(e.target.value)}
                    placeholder="Confirmer le mot de passe"
                    className="border border-[#1B1116]/20 rounded-lg px-3.5 py-2 text-sm"
                />
                <button
                    type="submit"
                    disabled={submitting || !token}
                    className="px-4 py-2 rounded-lg bg-[#C84B31] text-[#FBF8F4] text-sm font-semibold disabled:opacity-50"
                >
                    {submitting ? 'Activation...' : 'Activer le compte'}
                </button>
                <button
                    type="button"
                    onClick={onBackToLogin}
                    className="text-xs text-[#1B1116]/70 underline"
                >
                    Retour à la connexion
                </button>
            </form>
        </div>
    );
};