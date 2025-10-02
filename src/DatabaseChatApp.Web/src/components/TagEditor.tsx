import { useState, useRef, useEffect } from "react";
import { Plus, X, Tag, Check } from "lucide-react";

export type TagEditorProps = {
  tags: string[];
  availableTags?: string[];
  onTagsChange: (tags: string[]) => void;
  maxTags?: number;
  placeholder?: string;
  disabled?: boolean;
  allowCustomTags?: boolean;
  validateTag?: (tag: string) => string | null; // Returns error message or null
  className?: string;
  size?: "sm" | "md" | "lg";
};

export const TagEditor = ({
  tags,
  availableTags = [],
  onTagsChange,
  maxTags,
  placeholder = "Add tags...",
  disabled = false,
  allowCustomTags = true,
  validateTag,
  className = "",
  size = "md",
}: TagEditorProps) => {
  const [inputValue, setInputValue] = useState("");
  const [showSuggestions, setShowSuggestions] = useState(false);
  const [error, setError] = useState<string | null>(null);
  const inputRef = useRef<HTMLInputElement>(null);

  const sizeClasses = {
    sm: "text-xs px-2 py-1",
    md: "text-sm px-3 py-2",
    lg: "text-base px-4 py-3",
  };

  const tagSizeClasses = {
    sm: "px-2 py-0.5 text-xs",
    md: "px-2.5 py-1 text-xs",
    lg: "px-3 py-1.5 text-sm",
  };

  // Filter suggestions based on input and exclude already selected tags
  const filteredSuggestions = availableTags.filter(
    tag => 
      !tags.includes(tag) && 
      tag.toLowerCase().includes(inputValue.toLowerCase()) &&
      inputValue.trim() !== ""
  );

  const addTag = (tag: string) => {
    const trimmedTag = tag.trim();
    if (!trimmedTag) return;

    // Check for duplicates
    if (tags.includes(trimmedTag)) {
      setError("Tag already exists");
      return;
    }

    // Check max tags limit
    if (maxTags && tags.length >= maxTags) {
      setError(`Maximum ${maxTags} tags allowed`);
      return;
    }

    // Validate tag if validator provided
    if (validateTag) {
      const validationError = validateTag(trimmedTag);
      if (validationError) {
        setError(validationError);
        return;
      }
    }

    // Check if custom tags are allowed
    if (!allowCustomTags && !availableTags.includes(trimmedTag)) {
      setError("Only predefined tags are allowed");
      return;
    }

    setError(null);
    onTagsChange([...tags, trimmedTag]);
    setInputValue("");
    setShowSuggestions(false);
  };

  const removeTag = (tagToRemove: string) => {
    onTagsChange(tags.filter(tag => tag !== tagToRemove));
  };

  const handleKeyDown = (e: React.KeyboardEvent) => {
    if (e.key === "Enter" || e.key === ",") {
      e.preventDefault();
      addTag(inputValue);
    } else if (e.key === "Backspace" && !inputValue && tags.length > 0) {
      removeTag(tags[tags.length - 1]);
    } else if (e.key === "Escape") {
      setShowSuggestions(false);
      setInputValue("");
    }
  };

  const handleInputChange = (e: React.ChangeEvent<HTMLInputElement>) => {
    const value = e.target.value;
    setInputValue(value);
    setShowSuggestions(value.trim() !== "");
    setError(null);
  };

  const handleBlur = () => {
    // Delay hiding suggestions to allow clicking on them
    setTimeout(() => {
      setShowSuggestions(false);
      if (inputValue.trim()) {
        addTag(inputValue);
      }
    }, 150);
  };

  const canAddMore = !maxTags || tags.length < maxTags;

  useEffect(() => {
    if (error) {
      const timer = setTimeout(() => setError(null), 3000);
      return () => clearTimeout(timer);
    }
  }, [error]);

  return (
    <div className={`relative ${className}`} data-testid="tag-editor">
      <div className={`flex flex-wrap gap-2 p-3 border rounded-lg bg-slate-800/50 border-slate-600 ${disabled ? "opacity-50" : ""}`}>
        {tags.map((tag) => (
          <span
            key={tag}
            className={`inline-flex items-center gap-1 rounded-full bg-cyan-500/20 text-cyan-200 border border-cyan-500/40 font-medium ${tagSizeClasses[size]}`}
          >
            <Tag className="h-3 w-3" />
            {tag}
            {!disabled && (
              <button
                type="button"
                onClick={() => removeTag(tag)}
                className="hover:text-cyan-100 transition-colors"
                aria-label={`Remove ${tag} tag`}
              >
                <X className="h-3 w-3" />
              </button>
            )}
          </span>
        ))}
        
        {!disabled && canAddMore && (
          <div className="flex-1 min-w-[120px]">
            <input
              ref={inputRef}
              type="text"
              value={inputValue}
              onChange={handleInputChange}
              onKeyDown={handleKeyDown}
              onFocus={() => setShowSuggestions(inputValue.trim() !== "")}
              onBlur={handleBlur}
              placeholder={tags.length === 0 ? placeholder : ""}
              className={`w-full bg-transparent text-slate-200 placeholder:text-slate-500 outline-none ${sizeClasses[size]}`}
            />
          </div>
        )}

        {!disabled && !canAddMore && maxTags && (
          <span className="text-xs text-slate-400 px-2 py-1">
            {maxTags} tag limit reached
          </span>
        )}
      </div>

      {/* Error message */}
      {error && (
        <div className="mt-1 text-xs text-rose-400 flex items-center gap-1">
          <X className="h-3 w-3" />
          {error}
        </div>
      )}

      {/* Suggestions dropdown */}
      {showSuggestions && filteredSuggestions.length > 0 && (
        <div className="absolute z-10 mt-1 w-full bg-slate-800 border border-slate-600 rounded-lg shadow-lg max-h-48 overflow-y-auto">
          {filteredSuggestions.slice(0, 10).map((suggestion) => (
            <button
              key={suggestion}
              type="button"
              onClick={() => addTag(suggestion)}
              className="w-full px-3 py-2 text-left text-sm text-slate-200 hover:bg-slate-700 first:rounded-t-lg last:rounded-b-lg transition-colors flex items-center gap-2"
            >
              <Plus className="h-3 w-3 text-slate-400" />
              {suggestion}
            </button>
          ))}
          {allowCustomTags && inputValue.trim() && !availableTags.includes(inputValue.trim()) && (
            <button
              type="button"
              onClick={() => addTag(inputValue)}
              className="w-full px-3 py-2 text-left text-sm text-slate-200 hover:bg-slate-700 border-t border-slate-600 transition-colors flex items-center gap-2"
            >
              <Check className="h-3 w-3 text-emerald-400" />
              Create "{inputValue.trim()}"
            </button>
          )}
        </div>
      )}
    </div>
  );
};