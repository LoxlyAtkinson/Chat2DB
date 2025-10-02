import { useState } from "react";
import { Plus, X } from "lucide-react";

export type TagManagerProps = {
  tags: string[];
  availableTags?: string[];
  onTagsChange: (tags: string[]) => void;
  onAddTag?: (tag: string) => void;
  onRemoveTag?: (tag: string) => void;
  placeholder?: string;
  maxTags?: number;
  disabled?: boolean;
  className?: string;
};

export const TagManager = ({
  tags,
  availableTags = [],
  onTagsChange,
  onAddTag,
  onRemoveTag,
  placeholder = "Add a tag...",
  maxTags,
  disabled = false,
  className = "",
}: TagManagerProps) => {
  const [inputValue, setInputValue] = useState("");
  const [showSuggestions, setShowSuggestions] = useState(false);

  const filteredSuggestions = availableTags.filter(
    tag => 
      !tags.includes(tag) && 
      tag.toLowerCase().includes(inputValue.toLowerCase())
  );

  const handleAddTag = (tag: string) => {
    const trimmedTag = tag.trim();
    if (!trimmedTag || tags.includes(trimmedTag)) return;
    if (maxTags && tags.length >= maxTags) return;

    const newTags = [...tags, trimmedTag];
    onTagsChange(newTags);
    onAddTag?.(trimmedTag);
    setInputValue("");
    setShowSuggestions(false);
  };

  const handleRemoveTag = (tagToRemove: string) => {
    const newTags = tags.filter(tag => tag !== tagToRemove);
    onTagsChange(newTags);
    onRemoveTag?.(tagToRemove);
  };

  const handleKeyDown = (e: React.KeyboardEvent) => {
    if (e.key === "Enter" || e.key === ",") {
      e.preventDefault();
      handleAddTag(inputValue);
    } else if (e.key === "Backspace" && !inputValue && tags.length > 0) {
      handleRemoveTag(tags[tags.length - 1]);
    }
  };

  return (
    <div className={`relative ${className}`} data-testid="tag-manager">
      <div className="flex flex-wrap gap-2 p-3 border border-slate-600 rounded-lg bg-slate-800/50">
        {tags.map((tag) => (
          <span
            key={tag}
            className="inline-flex items-center gap-1 rounded-full bg-cyan-500/20 text-cyan-200 border border-cyan-500/40 px-2.5 py-1 text-xs font-medium"
          >
            {tag}
            {!disabled && (
              <button
                type="button"
                onClick={() => handleRemoveTag(tag)}
                className="hover:text-cyan-100 transition-colors"
                aria-label={`Remove ${tag} tag`}
              >
                <X className="h-3 w-3" />
              </button>
            )}
          </span>
        ))}
        
        {!disabled && (!maxTags || tags.length < maxTags) && (
          <input
            type="text"
            value={inputValue}
            onChange={(e) => setInputValue(e.target.value)}
            onKeyDown={handleKeyDown}
            onFocus={() => setShowSuggestions(true)}
            onBlur={() => setTimeout(() => setShowSuggestions(false), 150)}
            placeholder={tags.length === 0 ? placeholder : ""}
            className="flex-1 min-w-[120px] bg-transparent text-sm text-slate-200 placeholder:text-slate-500 outline-none"
          />
        )}
      </div>

      {showSuggestions && filteredSuggestions.length > 0 && (
        <div className="absolute z-10 mt-1 w-full bg-slate-800 border border-slate-600 rounded-lg shadow-lg">
          {filteredSuggestions.slice(0, 5).map((suggestion) => (
            <button
              key={suggestion}
              type="button"
              onClick={() => handleAddTag(suggestion)}
              className="w-full px-3 py-2 text-left text-sm text-slate-200 hover:bg-slate-700 first:rounded-t-lg last:rounded-b-lg transition-colors"
            >
              <Plus className="inline h-3 w-3 mr-2" />
              {suggestion}
            </button>
          ))}
        </div>
      )}
    </div>
  );
};