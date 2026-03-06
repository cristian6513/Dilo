import React from 'react';
import ReactMarkdown from 'react-markdown';
import rehypeSanitize from 'rehype-sanitize';
import { cn } from "@/lib/utils";

const ChatMessage = ({ role, content, delay = 0 }) => {
    const isBot = role === 'bot' || role === 'assistant';

    return (
        <div
            className={cn(
                "flex items-end gap-3 w-full animate-fade-in-up",
                !isBot && "justify-end"
            )}
            style={{ animationDelay: `${delay}s` }}
        >
            {isBot && (
                <div className="relative shrink-0">
                    <div
                        className="bg-center bg-no-repeat aspect-square bg-cover rounded-full w-10 h-10 shadow-lg border-2 border-white/50 dark:border-white/10 bg-white"
                        style={{ backgroundImage: 'url("/mascot.png")' }}
                    ></div>
                    <div className="absolute -bottom-0.5 -right-0.5 w-3 h-3 bg-green-500 border-2 border-white dark:border-[#0D111F] rounded-full"></div>
                </div>
            )}

            <div className={cn("flex flex-col gap-1 max-w-[85%]", isBot ? "items-start" : "items-end")}>
                <div className={cn(
                    "p-4",
                    isBot
                        ? "bg-white/70 dark:bg-[#0D111F]/80 backdrop-blur-xl border border-white/40 dark:border-white/10 rounded-2xl rounded-bl-sm text-[#181210] dark:text-gray-100 shadow-sm"
                        : "bg-gradient-to-br from-primary to-[#ff7850] shadow-[0_4px_16px_rgba(255,77,28,0.25)] rounded-2xl rounded-br-sm text-white relative overflow-hidden group"
                )}>
                    {/* User bubble shiny effect */}
                    {!isBot && <div className="absolute inset-0 bg-gradient-to-tr from-white/20 to-transparent opacity-0 group-hover:opacity-100 transition-opacity duration-500"></div>}

                    <div className="text-[15px] leading-relaxed relative z-10 prose prose-p:my-0 prose-headings:my-1 prose-ul:my-1 prose-sm dark:prose-invert max-w-none">
                        <ReactMarkdown rehypePlugins={[rehypeSanitize]}>{content}</ReactMarkdown>
                    </div>
                </div>
            </div>

            {/* User avatar — gradient with initials instead of external URL */}
            {!isBot && (
                <div className="w-10 h-10 rounded-full shrink-0 shadow-lg border-2 border-white/50 dark:border-white/10 flex items-center justify-center bg-gradient-to-br from-primary to-[#ff7850]">
                    <span className="text-white text-xs font-black select-none">Tú</span>
                </div>
            )}
        </div>
    );
};

export default ChatMessage;
