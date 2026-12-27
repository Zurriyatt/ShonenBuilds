"use client";
import { useRouter } from "next/navigation";
import React, { useState } from "react";
import { SectionHeader } from "@/components/rootLayout/headers";

const CONTACT_EMAIL = "zurriyat.dev@proton.me"; // ← swap with your real email

const REASONS = [
    { id: "general", label: "General Inquiry", subject: "General Inquiry", icon: "💬" },
    { id: "support", label: "Bug Report", subject: "Bug Report", icon: "🐛" },
    { id: "feedback", label: "Feedback", subject: "Feedback", icon: "✨" },
    { id: "partnership", label: "Partnership", subject: "Partnership", icon: "🤝" },
];

export default function ContactPage() {
    const router = useRouter();
    const [reason, setReason] = useState(REASONS[0]);
    const [name, setName] = useState("");
    const [message, setMessage] = useState("");

    const canSend = message.trim().length > 0;

    const handleOpenMail = () => {
        if (!canSend) return;
        const body = [name.trim() ? `From: ${name.trim()}` : null, "", message.trim()]
            .filter((line) => line !== null)
            .join("\n");

        const url = `mailto:${CONTACT_EMAIL}?subject=${encodeURIComponent(
            reason.subject,
        )}&body=${encodeURIComponent(body)}`;
        window.location.href = url;
    };

    return (
        <>
            <div
                className="sticky top-0 z-20 flex items-center justify-between px-4 lg:px-8 overflow-y-hidden"
                style={{
                    height: 52,
                    background: "color-mix(in srgb, var(--background) 92%, transparent)",
                    backdropFilter: "blur(16px)",
                    borderBottom: "1px solid var(--border)",
                }}
            >
                <button
                    onClick={() => router.back()}
                    className="flex items-center gap-1.5 text-muted-foreground hover:text-foreground transition-colors active:scale-95"
                >
                    <svg width="16" height="16" viewBox="0 0 16 16" fill="none">
                        <path
                            d="M10 3L5 8l5 5"
                            stroke="currentColor"
                            strokeWidth="1.8"
                            strokeLinecap="round"
                            strokeLinejoin="round"
                        />
                    </svg>
                    <span className="text-[12px] font-body">Back</span>
                </button>
                <span className="font-display font-bold text-[13px] lg:text-[14px] tracking-[0.12em] lg:tracking-[0.2em] text-foreground/70 uppercase">
                    Contact
                </span>
                <div className="w-8 h-8" />
            </div>

            <div className="flex flex-col lg:px-12 lg:py-8 sm:p-6 p-2 gap-8 max-w-3xl mx-auto w-full">
                <SectionHeader
                    icon="✉"
                    eyebrow="Get in touch"
                    badgeText="Reply < 24h"
                    title="Contact Us"
                    subtitle="Questions, bugs, or feedback — we read everything."
                    className="items-start justify-start"
                />

                <div className="rounded-2xl border border-border/50 bg-card/40 px-4 sm:px-6 py-5 sm:py-6 flex flex-col gap-5">
                    {/* Direct email */}
                    <div className="flex items-center justify-between gap-4 p-4 rounded-xl bg-primary/5 border border-primary/20">
                        <div className="flex flex-col gap-0.5 min-w-0">
                            <p className="text-[10px] uppercase tracking-widest font-bold text-muted-foreground">
                                Email us directly
                            </p>
                            <p className="font-mono text-sm text-primary truncate">{CONTACT_EMAIL}</p>
                        </div>
                        <a
                            href={`mailto:${CONTACT_EMAIL}`}
                            className="shrink-0 px-4 py-2 rounded-lg bg-primary text-primary-foreground text-xs font-semibold hover:opacity-90 transition-all"
                        >
                            Open Mail →
                        </a>
                    </div>

                    {/* Reason selector */}
                    <div className="flex flex-col gap-2">
                        <label className="text-[10px] uppercase tracking-widest font-bold text-muted-foreground">
                            What's this about?
                        </label>
                        <div className="grid grid-cols-2 sm:grid-cols-4 gap-2">
                            {REASONS.map((r) => {
                                const active = reason.id === r.id;
                                return (
                                    <button
                                        key={r.id}
                                        type="button"
                                        onClick={() => setReason(r)}
                                        className={`flex flex-col items-center gap-1 px-3 py-3 rounded-xl border text-xs font-semibold transition-all hover:cursor-pointer ${
                                            active
                                                ? "border-primary/50 bg-primary/15 text-primary"
                                                : "border-border/60 bg-background/40 text-muted-foreground hover:text-foreground"
                                        }`}
                                    >
                                        <span className="text-lg leading-none">{r.icon}</span>
                                        <span>{r.label}</span>
                                    </button>
                                );
                            })}
                        </div>
                    </div>

                    {/* Optional name */}
                    <div className="flex flex-col gap-1.5">
                        <label className="text-[10px] uppercase tracking-widest font-bold text-muted-foreground">
                            Your name <span className="opacity-50">(optional)</span>
                        </label>
                        <input
                            type="text"
                            value={name}
                            onChange={(e) => setName(e.target.value)}
                            maxLength={50}
                            placeholder="e.g. Tanaka"
                            className="w-full rounded-xl border border-border/60 bg-background/60 px-3.5 py-2 text-sm text-foreground placeholder:text-muted-foreground/60 focus:border-primary focus:outline-none"
                        />
                    </div>

                    {/* Message */}
                    <div className="flex flex-col gap-1.5">
                        <label className="text-[10px] uppercase tracking-widest font-bold text-muted-foreground">
                            Message
                        </label>
                        <textarea
                            value={message}
                            onChange={(e) => setMessage(e.target.value)}
                            maxLength={1000}
                            rows={5}
                            placeholder="Tell us what's up..."
                            className="w-full rounded-xl border border-border/60 bg-background/60 px-3.5 py-2 text-sm text-foreground placeholder:text-muted-foreground/60 focus:border-primary focus:outline-none resize-none"
                        />
                        <p className="text-[10px] text-muted-foreground text-right">{message.length} / 1000</p>
                    </div>

                    {/* Submit — opens mail client */}
                    <button
                        type="button"
                        onClick={handleOpenMail}
                        disabled={!canSend}
                        className="rounded-xl bg-primary px-4 py-3 text-sm font-bold text-primary-foreground transition-all hover:opacity-90 hover:cursor-pointer disabled:opacity-40 disabled:cursor-not-allowed"
                    >
                        Open in Mail App →
                    </button>

                    <p className="text-[11px] text-muted-foreground text-center">
                        This opens your default mail client with everything prefilled. Hit send from there.
                    </p>
                </div>

                {/* FAQ-ish small note */}
                <div className="rounded-2xl border border-border/40 bg-card/30 px-4 sm:px-6 py-4 flex flex-col gap-1">
                    <p className="text-xs font-bold text-foreground">No mail app configured?</p>
                    <p className="text-xs text-muted-foreground">
                        Copy the address <span className="font-mono text-primary">{CONTACT_EMAIL}</span> and send us a
                        mail from any client. Same inbox.
                    </p>
                </div>
            </div>
        </>
    );
}
