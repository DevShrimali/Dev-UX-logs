"use client";

import { useState } from "react";
import { InteractiveDesignCanvas } from "./interactive-canvas";
import { FeedbackSection } from "./feedback-section";

interface VersionFeedbackContainerProps {
  coverImage: string | null;
  feedback: any[];
  versionId: string;
  projectId: string;
}

export function VersionFeedbackContainer({
  coverImage,
  feedback,
  versionId,
  projectId,
}: VersionFeedbackContainerProps) {
  const [activeFeedbackId, setActiveFeedbackId] = useState<string | null>(null);
  const [draftCoords, setDraftCoords] = useState<{ x: number; y: number } | null>(null);

  const handleAddAtCoordinates = (x: number, y: number) => {
    setDraftCoords({ x, y });
  };

  const handleClearDraft = () => {
    setDraftCoords(null);
  };

  return (
    <div className="grid gap-6 lg:grid-cols-5 items-start">
      {coverImage ? (
        <>
          <div className="lg:col-span-3">
            <InteractiveDesignCanvas
              coverImage={coverImage}
              feedback={feedback}
              activeFeedbackId={activeFeedbackId}
              onSelectFeedback={setActiveFeedbackId}
              onAddFeedbackAtCoordinates={handleAddAtCoordinates}
            />
          </div>
          <div className="lg:col-span-2">
            <FeedbackSection
              feedback={feedback}
              versionId={versionId}
              projectId={projectId}
              activeFeedbackId={activeFeedbackId}
              onSelectFeedback={setActiveFeedbackId}
              draftCoords={draftCoords}
              onClearDraft={handleClearDraft}
            />
          </div>
        </>
      ) : (
        <div className="lg:col-span-5">
          <FeedbackSection
            feedback={feedback}
            versionId={versionId}
            projectId={projectId}
            activeFeedbackId={activeFeedbackId}
            onSelectFeedback={setActiveFeedbackId}
            draftCoords={draftCoords}
            onClearDraft={handleClearDraft}
          />
        </div>
      )}
    </div>
  );
}
