import React, { useState } from "react";
import { Button } from "@/components/ui/button";
import { Dialog, DialogContent, DialogHeader, DialogTitle } from "@/components/ui/dialog";
import { X } from "lucide-react";

interface MoodSelectorProps {
  isOpen: boolean;
  onClose: () => void;
  onMoodSelect: (mood: string | null) => void;
}

const moods = [
  { emoji: "😊", label: "Happy", description: "Feeling great!" },
  { emoji: "😤", label: "Frustrated", description: "Something's not working" },
  { emoji: "🤔", label: "Confused", description: "Need more clarity" },
  { emoji: "💡", label: "Inspired", description: "Got a brilliant idea" },
  { emoji: "🔥", label: "Excited", description: "This is awesome!" }
];

export function MoodSelector({ isOpen, onClose, onMoodSelect }: MoodSelectorProps) {
  const [selectedMood, setSelectedMood] = useState<string | null>(null);

  const handleMoodClick = (moodEmoji: string) => {
    setSelectedMood(moodEmoji);
  };

  const handleSubmit = () => {
    onMoodSelect(selectedMood);
    onClose();
    setSelectedMood(null);
  };

  const handleSkip = () => {
    onMoodSelect(null);
    onClose();
    setSelectedMood(null);
  };

  return (
    <Dialog open={isOpen} onOpenChange={onClose}>
      <DialogContent className="max-w-[calc(100vw-2rem)] sm:max-w-sm mx-auto bg-white border-0 shadow-2xl rounded-2xl">
        <DialogHeader className="text-center pb-4">
          <DialogTitle className="text-xl font-semibold text-gray-900">
            How are you feeling?
          </DialogTitle>
          <p className="text-gray-600 text-sm mt-2">
            Help us understand your current mood (optional)
          </p>
        </DialogHeader>

        <div className="grid grid-cols-5 gap-4 py-6">
          {moods.map((mood) => (
            <div key={mood.emoji} className="flex flex-col items-center">
              <button
                onClick={() => handleMoodClick(mood.emoji)}
                className={`w-14 h-14 rounded-xl flex items-center justify-center text-3xl transition-all duration-200 hover:scale-105 active:scale-95 ${
                  selectedMood === mood.emoji
                    ? 'bg-primary/10 ring-2 ring-primary shadow-lg scale-105'
                    : 'bg-gray-50 hover:bg-gray-100 border border-gray-200 hover:border-gray-300 hover:shadow-md'
                }`}
                title={`${mood.label} - ${mood.description}`}
              >
                {mood.emoji}
              </button>
              <span className="text-xs text-gray-500 mt-1 text-center leading-tight">
                {mood.label}
              </span>
            </div>
          ))}
        </div>

        {selectedMood && (
          <div className="text-center py-2">
            <p className="text-sm text-gray-700 font-medium">
              Selected: <span className="text-lg">{selectedMood}</span> {moods.find(m => m.emoji === selectedMood)?.label}
            </p>
          </div>
        )}

        <div className="flex gap-3 pt-4">
          <Button
            variant="outline"
            onClick={handleSkip}
            className="flex-1 border-gray-300 hover:bg-gray-50 rounded-lg"
          >
            Skip
          </Button>
          <Button
            onClick={handleSubmit}
            className="flex-1 modern-button text-white shadow-lg rounded-lg"
          >
            {selectedMood ? 'Submit with Mood' : 'Submit'}
          </Button>
        </div>
      </DialogContent>
    </Dialog>
  );
}