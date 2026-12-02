import { useEffect, useState } from "react";
import { Button } from "@/components/ui/button";

export default function QuestionButton() {
    const [speakerNotified, setSpeakerNotified] = useState(false);

    const handleClick = () => {
        window.dispatchEvent(new CustomEvent("question:request"));
        setSpeakerNotified(true);
    };

    useEffect(() => {
        if (!speakerNotified) return;

        const timeout = window.setTimeout(() => {
            setSpeakerNotified(false);
        }, 1_000);

        return () => window.clearTimeout(timeout);
    }, [speakerNotified]);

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