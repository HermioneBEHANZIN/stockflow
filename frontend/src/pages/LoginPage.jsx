import React, { useState } from 'react';
import StockFlowLogo from '../assets/logo-stockflow.svg';

export const LoginPage = ({ onLogin }) => {
    const [formData, setFormData] = useState({
        nom: '',
        email: '',
        password: ''
    });

    const handleChange = (e) => {
        const { name, value } = e.target;
        setFormData((prevData) => ({
            ...prevData,
            [name]: value
        }));
    };

    const handleSubmit = (e) => {
        e.preventDefault();
        const cleanedData = {
            nom: formData.nom.trim(),
            email: formData.email.trim(),
            password: formData.password,
        };
        if (!cleanedData.nom) return;

        if (onLogin) {
            onLogin(cleanedData);
        }
        setFormData({ nom: '', email: '', password: '' });
    };

    return (
        <div className='bg-[#FBF8F4] text-[#1B1116] min-h-screen w-full flex items-center justify-center p-4'>
            <div className='w-full max-w-md'>
                <div className='flex flex-col items-center gap-3 text-center'>
                    <img src={StockFlowLogo} alt="Logo de StockFlow" className='h-16 w-16' />
                    <h1 className='text-4xl font-bold'>StockFlow</h1>
                    <p className='text-sm text-[#1B1116]/75'>Connectez-vous pour accéder à la gestion des stocks</p>
                </div>

                <form onSubmit={handleSubmit} className='bg-white p-6 rounded-2xl shadow-sm mt-6 border border-[#1B1116]/10'>
                    <div className='flex flex-col gap-1'>
                        <label htmlFor="nom" className='text-sm font-bold'>Nom d'utilisateur</label>
                        <input
                            type="text"
                            id='nom'
                            name='nom'
                            placeholder='Ex: Jean Dupont'
                            value={formData.nom}
                            onChange={handleChange}
                            required
                            className='placeholder:text-[#1B1116]/40 w-full border border-[#1B1116]/30 rounded-lg px-3 py-2 focus:outline-none focus:border-[#C84B31]'
                        />
                    </div>

                    <div className='mt-4 flex flex-col gap-1'>
                        <label htmlFor="email" className='text-sm font-bold'>Email</label>
                        <input
                            type="email"
                            id='email'
                            placeholder='Ex: jeandupont@gmail.com'
                            name='email'
                            value={formData.email}
                            onChange={handleChange}
                            required
                            className='placeholder:text-[#1B1116]/40 w-full border border-[#1B1116]/30 rounded-lg px-3 py-2 focus:outline-none focus:border-[#C84B31]'
                        />
                    </div>

                    <div className='mt-4 flex flex-col gap-1'>
                        <label htmlFor="password" className='text-sm font-bold'>Mot de passe</label>
                        <input
                            type="password"
                            id='password'
                            placeholder='******'
                            name='password'
                            value={formData.password}
                            onChange={handleChange}
                            required
                            className='placeholder:text-[#1B1116]/40 w-full border border-[#1B1116]/30 rounded-lg px-3 py-2 focus:outline-none focus:border-[#C84B31]'
                        />
                    </div>

                    <button
                        type='submit'
                        className="mt-6 w-full py-2.5 px-4 bg-[#C84B31] text-[#FBF8F4] font-semibold rounded-lg hover:bg-[#b03e27] transition cursor-pointer"
                    >
                        Se connecter
                    </button>
                </form>
            </div>
        </div>
    );
};