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
  { emoji: "😅", label: "Relieved", description: "Finally figured it out" },
  { emoji: "🔥", label: "Excited", description: "This is awesome!" },
  { emoji: "😩", label: "Overwhelmed", description: "Too much to handle" },
  { emoji: "🎯", label: "Focused", description: "On the right track" },
  { emoji: "🤗", label: "Grateful", description: "Appreciate the help" },
  { emoji: "🚀", label: "Motivated", description: "Ready to tackle this" }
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
      <DialogContent className="sm:max-w-md mx-auto bg-gradient-to-br from-blue-50 to-purple-50 border-0 shadow-xl">
        <DialogHeader className="text-center pb-4">
          <DialogTitle className="text-2xl font-bold bg-gradient-to-r from-blue-600 to-purple-600 bg-clip-text text-transparent">
            How are you feeling?
          </DialogTitle>
          <p className="text-gray-600 text-sm mt-2">
            Help us understand your current mood (optional)
          </p>
        </DialogHeader>

        <div className="grid grid-cols-5 gap-3 py-4">
          {moods.map((mood) => (
            <div key={mood.emoji} className="flex flex-col items-center">
              <button
                onClick={() => handleMoodClick(mood.emoji)}
                className={`w-12 h-12 rounded-full flex items-center justify-center text-2xl transition-all duration-200 hover:scale-110 active:scale-95 ${
                  selectedMood === mood.emoji
                    ? 'bg-blue-100 ring-2 ring-blue-500 shadow-lg scale-110'
                    : 'bg-white hover:bg-gray-50 shadow-md hover:shadow-lg'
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
            <p className="text-sm text-gray-600">
              Selected: <span className="text-lg">{selectedMood}</span> {moods.find(m => m.emoji === selectedMood)?.label}
            </p>
          </div>
        )}

        <div className="flex gap-3 pt-4">
          <Button
            variant="outline"
            onClick={handleSkip}
            className="flex-1 border-gray-300 hover:bg-gray-50"
          >
            Skip
          </Button>
          <Button
            onClick={handleSubmit}
            className="flex-1 bg-gradient-to-r from-blue-600 to-purple-600 hover:from-blue-700 hover:to-purple-700 text-white shadow-lg"
          >
            {selectedMood ? 'Submit with Mood' : 'Submit'}
          </Button>
        </div>
      </DialogContent>
    </Dialog>
  );
}