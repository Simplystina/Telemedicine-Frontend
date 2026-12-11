import { useState } from 'react';
import { FiPlus } from 'react-icons/fi';
import { faqData } from '../data';
import { Section } from './Section';

const SUPPORT_EMAIL = 'support@likita24.com';

function FAQ() {
    const [openIndex, setOpenIndex] = useState<number | null>(null);

    const toggleAccordion = (index: number) => {
        setOpenIndex(openIndex === index ? null : index);
    };

    const ring = 'focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-primary-400 rounded';

    return (
        <Section id="faq">
            {/* Top row: big light heading left, intro right */}
            <div className="grid gap-4 lg:grid-cols-2 lg:gap-12">
                <h2 className="font-archivo text-5xl font-normal leading-none tracking-tight text-neutral-900 sm:text-6xl lg:text-7xl">
                    Questions?
                </h2>
                <p className="max-w-md font-inter text-base leading-relaxed text-neutral-600 lg:pt-3 lg:text-lg">
                    If you have questions, we have answers for you here. In case we don't, please feel free to reach out to us at{' '}
                    <a href={`mailto:${SUPPORT_EMAIL}`} className={`text-primary-600 underline decoration-primary-300 underline-offset-4 hover:decoration-primary-600 ${ring}`}>
                        {SUPPORT_EMAIL}
                    </a>
                </p>
            </div>

            {/* Bottom row: category label left, accordion right */}
            <div className="mt-10 grid gap-4 sm:mt-14 lg:mt-20 lg:grid-cols-2 lg:gap-12">
                <h3 className="font-archivo text-2xl font-normal leading-tight text-neutral-900 sm:text-3xl lg:text-4xl">
                    General questions
                </h3>

                <ul className="border-t border-neutral-900/80">
                    {faqData.map((faq, index) => {
                        const isOpen = openIndex === index;
                        const panelId = `faq-panel-${index}`;
                        const buttonId = `faq-button-${index}`;
                        return (
                            <li key={faq.question} className="border-b border-neutral-900/80">
                                <button
                                    id={buttonId}
                                    type="button"
                                    onClick={() => toggleAccordion(index)}
                                    aria-expanded={isOpen}
                                    aria-controls={panelId}
                                    className={`flex min-h-14 w-full items-center justify-between gap-6 py-4 text-left font-inter text-base font-semibold leading-snug text-neutral-900 transition-colors hover:text-primary-600 sm:text-lg ${ring}`}
                                >
                                    <span>{faq.question}</span>
                                    <FiPlus
                                        className={`h-6 w-6 shrink-0 stroke-[1.5] transition-transform duration-300 ${isOpen ? 'rotate-45' : ''}`}
                                        aria-hidden="true"
                                    />
                                </button>

                                {/* grid-rows trick animates to the answer's real height */}
                                <div
                                    id={panelId}
                                    role="region"
                                    aria-labelledby={buttonId}
                                    aria-hidden={!isOpen}
                                    className={`grid transition-[grid-template-rows] duration-300 ease-out ${isOpen ? 'grid-rows-[1fr]' : 'grid-rows-[0fr]'}`}
                                >
                                    <div className="overflow-hidden">
                                        <p className="pb-5 pr-12 font-inter text-sm leading-relaxed text-neutral-600 sm:text-base">
                                            {faq.answer}
                                        </p>
                                    </div>
                                </div>
                            </li>
                        );
                    })}
                </ul>
            </div>
        </Section>
    )
}

export default FAQ;
