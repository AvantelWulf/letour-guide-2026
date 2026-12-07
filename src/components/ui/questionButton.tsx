import { useEffect, useState } from "react";
import { Button } from "@/components/ui/button";

export default function QuestionButton() {
    const [speakerNotified, setSpeakerNotified] = useState(false);

    const handleClick = () => {
        window.dispatchEvent(new CustomEvent("question:request"));
        setSpeakerNotified(true);
    };

    useEffect(() => {
        const handleQuestionState = (event: Event) => {
            if (!(event instanceof CustomEvent)) return;

            const pending = (event as CustomEvent<{ pending: unknown }>).detail.pending;
            if (typeof pending === "boolean") {
                setSpeakerNotified(pending);
            }
        };

        window.addEventListener("question:state", handleQuestionState);
        return () => window.removeEventListener("question:state", handleQuestionState);
    }, []);

    return (
        <Button
            // onClick={() => setSpeakerNotified(true)}
            onClick={handleClick}
            disabled={speakerNotified}
            variant="letu"
            className="mt-[6vw] text-[28px] font-bold w-50 h-50 rounded-full px-6 py-2"
        >
            {speakerNotified ?
                (<>Speaker <br /> Notified </>) :
                (<>Ask a<br />Question</>)
            }
        </Button>
    );
}