import { useEffect, useState } from "react";
import { Button } from "@/components/ui/button";

export default function QuestionButton() {
    const [speakerNotified, setSpeakerNotified] = useState(false);

    useEffect(() => {
        if (!speakerNotified) return;

        const timeout = window.setTimeout(() => {
            setSpeakerNotified(false);
        }, 15_000);

        return () => window.clearTimeout(timeout);
    }, [speakerNotified]);

    return (
        <Button
            onClick={() => setSpeakerNotified(true)}
            variant="letu"
            className="mt-[6vw] text-[28px] font-bold w-50 h-50 rounded-full px-6 py-2"
        >
            {speakerNotified ? (
                "Speaker Notified"
            ) : (
                <>
                    Ask a
                    <br/>
                    Question
                </>
            )}
        </Button>
    );
}