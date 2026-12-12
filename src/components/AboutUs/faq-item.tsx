"use client";

import React, { useState } from "react";
import { Plus, Minus, HelpCircle } from 'lucide-react';
import type { FaqTranslations } from "@/translations/faq";
import FaqAnswer from "@/components/ui/FaqAnswer";
import { getPlainTextFromHtml } from "@/lib/parse-cms-html";

interface FaqItemProps {
  question: string;
  answer: string;
  isOpen: boolean;
  onToggle: () => void;
  translations: FaqTranslations;
  index: number;
}

const FaqItem: React.FC<FaqItemProps> = ({
  question,
  answer,
  isOpen,
  onToggle,
  translations,
  index,
}) => {
  const [isExpanded, setIsExpanded] = useState(false);
  const shouldTruncate = getPlainTextFromHtml(answer).length > 200;

  return (
    <div className="relative overflow-hidden rounded-2xl bg-gradient-to-r from-[#f8faff] to-[#e8eaf3] shadow-sm transition-shadow duration-300 hover:shadow-md reveal">
      <button
        className="w-full p-4 text-left focus:outline-none focus:ring-2 focus:ring-[#62a0f6] focus:ring-inset sm:p-6"
        onClick={onToggle}
        aria-expanded={isOpen}
        aria-controls={`faq-answer-${index}`}
        aria-label={isOpen ? translations.collapseAnswer : translations.expandAnswer}
      >
        <div className="flex items-start gap-4">
          {/* Question Icon */}
          <div className="flex-shrink-0 mt-1">
            <div className="w-8 h-8 bg-[#62a0f6] rounded-full flex items-center justify-center">
              <HelpCircle className="w-4 h-4 text-white" />
            </div>
          </div>

          {/* Question Content */}
          <div className="flex-1 min-w-0">
            <h3 className="mb-1 pr-4 text-base font-semibold text-[#1e1e1e] sm:pr-8 sm:text-lg">
              {question}
            </h3>
            
            {/* Answer */}
            
              {isOpen && (
                <div id={`faq-answer-${index}`} className="mt-4 reveal" style={{ overflow: "hidden" }}>
                  <div className="text-[#4a5568] leading-relaxed">
                    <FaqAnswer
                      html={answer}
                      clamp={shouldTruncate && !isExpanded}
                    />
                    
                    {/* Read More/Less Button */}
                    {shouldTruncate && (
                      <button
                        onClick={(e) => {
                          e.stopPropagation();
                          setIsExpanded(!isExpanded);
                        }}
                        className="mt-3 text-[#62a0f6] hover:text-[#4f8ae8] font-medium text-sm transition-colors duration-200"
                      >
                        {isExpanded ? translations.readLess : translations.readMore}
                      </button>
                    )}
                  </div>
                </div>
              )}
            
          </div>

          {/* Toggle Icon */}
          <div className="flex-shrink-0">
            <div className="w-8 h-8 bg-[#143087] rounded-full flex items-center justify-center">
              {isOpen ? (
                <Minus className="w-4 h-4 text-white" />
              ) : (
                <Plus className="w-4 h-4 text-white" />
              )}
            </div>
          </div>
        </div>
      </button>
    </div>
  );
};

export default FaqItem;
