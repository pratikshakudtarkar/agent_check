/* ==========================================
   AGENTCHECK - FIX ADVISOR
========================================== */

function generateFixAdvice(findings) {

    if (!Array.isArray(findings)) {
        return [];
    }

    return findings.map((finding, index) => {

        const severity = finding.severity || "info";
        const location = finding.location || "Unknown location";
        const message = finding.message || "No explanation available.";
        const suggestion = finding.suggestion || "Review this finding manually.";

        let explanation = "";
        let action = "";

        // Explain the finding
        switch (true) {

            case message.toLowerCase().includes("front-man"):
                explanation =
                    "The front-man agent mentioned in the manifest does not match the available agent definitions.";
                action =
                    "Check the agent name in the network file and make it consistent with the manifest.";
                break;

            case message.toLowerCase().includes("missing"):
                explanation =
                    "A required field or configuration entry could not be found.";
                action =
                    "Add the missing field or correct the reference.";
                break;

            case message.toLowerCase().includes("type"):
                explanation =
                    "A field has an unexpected data type.";
                action =
                    "Check whether the value should be a string, number, boolean, array or object.";
                break;

            case message.toLowerCase().includes("description"):
                explanation =
                    "The tool or agent does not have a usable description.";
                action =
                    "Add a clear, non-empty description.";
                break;

            case message.toLowerCase().includes("required"):
                explanation =
                    "The required field list contains an invalid or undeclared property.";
                action =
                    "Declare the property or remove it from the required list.";
                break;

            case message.toLowerCase().includes("export"):
                explanation =
                    "The linking export configuration contains an inconsistent or invalid entry.";
                action =
                    "Compare the export entry with the network definitions in the manifest.";
                break;

            case message.toLowerCase().includes("unsupported"):
                explanation =
                    "The validator encountered a configuration feature it does not currently support.";
                action =
                    "Check the Neuro SAN reference and verify compatibility manually.";
                break;

            default:
                explanation =
                    "The validator detected a configuration issue that needs review.";
                action = suggestion;
        }

        return {
            id: index + 1,
            check: finding.check || "Unknown",
            severity,
            location,
            message,
            explanation,
            suggestion,
            recommendedAction: action,
            status: "Open"
        };
    });
}


// Group findings by severity
function groupFixAdvice(advice) {

    const grouped = {
        error: [],
        warning: [],
        info: []
    };

    advice.forEach(item => {

        if (grouped[item.severity]) {
            grouped[item.severity].push(item);
        } else {
            grouped.info.push(item);
        }

    });

    return grouped;
}


// Generate summary
function getFixAdviceSummary(advice) {

    const grouped = groupFixAdvice(advice);

    return {
        total: advice.length,
        errors: grouped.error.length,
        warnings: grouped.warning.length,
        info: grouped.info.length
    };
}


// Export functions for testing and integration
if (typeof module !== "undefined" && module.exports) {
    module.exports = {
        generateFixAdvice,
        groupFixAdvice,
        getFixAdviceSummary
    };
}
