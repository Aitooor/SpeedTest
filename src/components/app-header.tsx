"use client";

import React from 'react';
import Link from 'next/link';
import { usePathname } from 'next/navigation';
import { getCurrentUiLanguage, getLocalizedHeaderCopy } from '../lib/i18n';
import ThemeToggle from './theme-toggle';
import LanguageToggle from './language-toggle';

const AppHeader: React.FC = () => {
    const pathname = usePathname();
    const [language, setLanguage] = React.useState('en');

    React.useEffect(() => {
        const syncLanguage = () => {
            setLanguage(getCurrentUiLanguage());
        };

        syncLanguage();
        window.addEventListener('languagePreferenceChanged', syncLanguage);

        return () => {
            window.removeEventListener('languagePreferenceChanged', syncLanguage);
        };
    }, []);

    const isDocsRoute = pathname?.startsWith('/docs');
    const targetHref = isDocsRoute ? '/' : '/docs';
    const copy = getLocalizedHeaderCopy(language);
    const targetLabel = isDocsRoute ? copy.navMainLabel : copy.navDocsLabel;
    const targetIcon = isDocsRoute ? '⌂' : '?';

    return (
        <header className="site-header">
            <div className="header-controls">
                <Link className={`header-link${isDocsRoute ? ' is-active' : ''}`} href={targetHref}>
                    <span className="header-link-icon" aria-hidden="true">{targetIcon}</span>
                    <span className="header-link-label">{targetLabel}</span>
                </Link>
                <LanguageToggle />
                <ThemeToggle />
            </div>
        </header>
    );
};

export default AppHeader;