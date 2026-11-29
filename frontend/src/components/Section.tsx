import React from 'react';

interface SectionProps {
    id?: string;
    children?: React.ReactNode;
    footer?: React.ReactNode;
}

export default function Section({ id, children, footer }: SectionProps) {
    return (
        <section
            id={id}
            className="flex min-h-[calc(100dvh_-_4rem)] sm:min-h-[calc(100dvh_-_5rem)] snap-start snap-always scroll-mt-16 sm:scroll-mt-20 flex-col"
        >
            <div className="mx-auto flex w-full max-w-6xl flex-1 flex-col justify-center px-4 py-6 sm:py-12 sm:px-6 lg:px-8">
                {children}
            </div>
            {footer}
        </section>
    )
}