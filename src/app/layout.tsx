import React from 'react';
import { Sora, Space_Grotesk } from 'next/font/google';
import AppHeader from '../components/app-header';
import './globals.css';

interface LayoutProps {
    children: React.ReactNode;
}

const sora = Sora({
    subsets: ['latin'],
    variable: '--font-heading',
    weight: ['500', '600', '700'],
});

const spaceGrotesk = Space_Grotesk({
    subsets: ['latin'],
    variable: '--font-body',
    weight: ['400', '500', '600'],
});

const RootLayout: React.FC<LayoutProps> = ({ children }) => {
    return (
        <html lang="en">
            <body className={`${sora.variable} ${spaceGrotesk.variable}`} suppressHydrationWarning>
                <div className="layout">
                    <AppHeader />
                    <main className="site-main">
                        {children}
                    </main>
                    <footer className="site-footer">
                        <p>&copy; {new Date().getFullYear()} Modern Speed Test. All rights reserved.</p>
                    </footer>
                </div>
            </body>
        </html>
    );
};

export default RootLayout;