
// ==========================================
// C1: BASIC NETWORK STRUCTURE VALIDATION
// ==========================================

function validateNetworkStructure(data) {
    const errors = [];

    if (
        data === null ||
        typeof data !== "object" ||
        Array.isArray(data)
    ) {
        errors.push("Network configuration must be a JSON object.");
        return errors;
    }

    if (!("tools" in data)) {
        errors.push("Missing top-level 'tools' property.");
        return errors;
    }

    if (!Array.isArray(data.tools)) {
        errors.push("'tools' must be an array.");
        return errors;
    }

    if (data.tools.length === 0) {
        errors.push("Network must contain at least one agent definition.");
    }

    return errors;
}


// ==========================================
// C2: AGENT DEFINITION VALIDATION
// ==========================================

    
function validateAgentDefinitions(data) {
    const errors = [];
    const names = new Set();

    if (!Array.isArray(data.tools)) {
        return errors;
    }

    data.tools.forEach((agent, index) => {

        // Check whether the definition is an object
        if (
            agent === null ||
            typeof agent !== "object" ||
            Array.isArray(agent)
        ) {
            errors.push(`tools[${index}] must be an object.`);
            return;
        }

        // Check name
        if (
            typeof agent.name !== "string" ||
            agent.name.trim() === ""
        ) {
            errors.push(`tools[${index}] is missing a valid name.`);
            return;
        }

        // Check name format
        const namePattern = /^[a-zA-Z0-9_-]+$/;

        if (!namePattern.test(agent.name)) {
            errors.push(`Invalid agent name: ${agent.name}`);
        }

        // Check duplicate names
        if (names.has(agent.name)) {
            errors.push(`Duplicate definition name: ${agent.name}`);
        }

        names.add(agent.name);

        // Identify toolbox definitions
        if ("toolbox" in agent) {

            if (
                typeof agent.toolbox !== "string" ||
                agent.toolbox.trim() === ""
            ) {
                errors.push(
                    `tools[${index}].toolbox must be a non-empty string.`
                );
            }

            // Toolbox definitions cannot have their own tools list
            if ("tools" in agent) {
                errors.push(
                    `tools[${index}]: A toolbox definition cannot have its own tools field.`
                );
            }

            return;
        }

        // Validate ordinary agent definitions
        if (
            agent.function === null ||
            typeof agent.function !== "object" ||
            Array.isArray(agent.function)
        ) {
            errors.push(
                `tools[${index}].function must be an object.`
            );
            return;
        }

        // Every agent needs a function description
        if (
            typeof agent.function.description !== "string" ||
            agent.function.description.trim() === ""
        ) {
            errors.push(
                `tools[${index}].function.description must be a non-empty string.`
            );
        }

    });

    return errors;
}


// Check whether a URL follows the MCP URL pattern
function isMcpUrl(value) {
    try {
        const url = new URL(value);

        if (!isValidHttpUrl(value)) {
            return false;
        }

        // MCP URLs must not contain fragments
        if (url.hash !== "") {
            return false;
        }

        // Check hostname for an MCP label
        const hostnameHasMcp = url.hostname
            .split(".")
            .includes("mcp");

        // Check path for an MCP segment
        const pathHasMcp = url.pathname
            .split("/")
            .includes("mcp");

        return hostnameHasMcp || pathHasMcp;

    } catch {
        return false;
    }
}

function isValidHttpUrl(value) {
    try {
        const url = new URL(value);

        return (
            (url.protocol === "http:" || url.protocol === "https:") &&
            Boolean(url.hostname)
        );

    } catch {
        return false;
    }
}


function validateReferences(data) {
    const errors = [];
    const warnings = [];

    if (!Array.isArray(data.tools)) {
        return errors;
    }

    // Collect all declared agent names
    // Collect all declared agent names
const agentNames = new Set(
    data.tools
        .filter(agent =>
            agent !== null &&
            typeof agent === "object" &&
            !Array.isArray(agent) &&
            typeof agent.name === "string"
        )
        .map(agent => agent.name)
);

    // Inspect each agent's references
    data.tools.forEach((agent, index) => {

        if (
            agent === null ||
            typeof agent !== "object" ||
            Array.isArray(agent) ||
            !Array.isArray(agent.tools)
        ) {
            return;
        }

        agent.tools.forEach((reference, refIndex) => {

            // Dictionary-form reference
            if (
                reference !== null &&
                typeof reference === "object" &&
                !Array.isArray(reference)
            ) {
                if (
                    typeof reference.url !== "string" ||
                    !isValidHttpUrl(reference.url)
                ) {
                    errors.push(
                        `tools[${index}].tools[${refIndex}]: Invalid MCP URL.`
                    );
                }

                if (reference.tools !== undefined) {

    if (!Array.isArray(reference.tools)) {

        errors.push(
            `tools[${index}].tools[${refIndex}]: MCP tools filter must be an array.`
        );

    } else {

        reference.tools.forEach((toolName, toolIndex) => {

            if (
                typeof toolName !== "string" ||
                toolName.trim() === ""
            ) {
                errors.push(
                    `tools[${index}].tools[${refIndex}].tools[${toolIndex}]: MCP tool name must be a non-empty string.`
                );
            }

        });

    }
}

                return;
            }

            // Reference must be a non-empty string
            if (
                typeof reference !== "string" ||
                reference.trim() === ""
            ) {
                errors.push(
                    `tools[${index}].tools[${refIndex}]: Reference must be a non-empty string.`
                );
                return;
            }

            const value = reference.trim();

            // Internal agent reference
            if (agentNames.has(value)) {
    return;
}
            

            // Same-server external reference
            if (value.startsWith("/")) {
                if (value.startsWith("//")) {
                    errors.push(`Invalid same-server reference: ${value}`);
                }
                return;
            }

            // External URL reference
           // External URL and MCP reference
if (/^https?:\/\//i.test(value)) {

    if (!isValidHttpUrl(value)) {
        errors.push(`Invalid URL reference: ${value}`);
        return;
    }

    const url = new URL(value);

    const hostnameHasMcp = url.hostname
        .split(".")
        .includes("mcp");

    const pathHasMcp = url.pathname
        .split("/")
        .includes("mcp");

    // If it looks like an MCP URL, validate MCP rules
    if (hostnameHasMcp || pathHasMcp) {

        if (!isMcpUrl(value)) {
            errors.push(`Invalid MCP URL: ${value}`);
        }

        return;
    }

    // Otherwise, treat it as an external agent URL
    return;
}

            // Unresolved internal reference
            // Reference could be a toolbox tool
// Unresolved internal reference
errors.push(
    `Unresolved internal reference: ${value}`
);
        });
    });

    return {
    errors: errors,
    warnings: warnings
};
}


// ==========================================
// MAIN REACT APPLICATION
// ==========================================

function App() {

    const [selectedFile, setSelectedFile] = React.useState(null);

    const [result, setResult] = React.useState("");
    const [error, setError] = React.useState("");

    const [structureErrors, setStructureErrors] = React.useState([]);
    const [agentErrors, setAgentErrors] = React.useState([]);
    const [referenceErrors, setReferenceErrors] = React.useState([]);
    const [referenceWarnings, setReferenceWarnings] = React.useState([]);

    const [validated, setValidated] = React.useState(false);


    // ==========================================
    // HANDLE FILE UPLOAD
    // ==========================================

    
async function handleFileChange(event) {

    const file = event.target.files[0];

    if (!file) return;

    // Reset previous results
    setSelectedFile(file);

    setResult("");
    setError("");

    setStructureErrors([]);
    setAgentErrors([]);
    setReferenceErrors([]);
    setReferenceWarnings([]);

    setValidated(false);

    try {

        // Read uploaded file
        const text = await file.text();

        // Parse JSON
        const data = JSON.parse(text);

        setResult("Valid JSON syntax!");

        // Run C1
        const c1Errors = validateNetworkStructure(data);
        setStructureErrors(c1Errors);

        console.log("Uploaded JSON:", data);
        console.log("C1 errors:", c1Errors);

        // Run C2 and C3 when the basic structure is usable
        if (c1Errors.length === 0) {

            // Run C2
            const c2Errors = validateAgentDefinitions(data);
            setAgentErrors(c2Errors);

            console.log("C2 errors:", c2Errors);

            // Run C3
            const c3Result = validateReferences(data);

            setReferenceErrors(c3Result.errors);
            setReferenceWarnings(c3Result.warnings);

            console.log("C3 errors:", c3Result.errors);
            console.log("C3 warnings:", c3Result.warnings);
        }

        setValidated(true);

    } catch (err) {

        setError("Invalid JSON: " + err.message);

    }
}

    // ==========================================
    // USER INTERFACE
    // ==========================================

    return (
        <div>

            <nav className="navbar">

                <div className="logo">
    <span className="logo-icon">
        <svg
            xmlns="http://www.w3.org/2000/svg"
            width="30"
            height="30"
            viewBox="0 0 24 24"
            fill="none"
            stroke="currentColor"
            strokeWidth="2"
            strokeLinecap="round"
            strokeLinejoin="round"
        >
            <path d="M12 22s8-4 8-11V5l-8-3-8 3v6c0 7 8 11 8 11z" />
            <path d="m9 12 2 2 4-4" />
        </svg>
    </span>

    <span className="logo-agent">Agent</span><span className="logo-check">Check</span>
</div>
                <div className="nav-status">
                    Configuration Validator
                </div>

            </nav>


            <main className="container">

                <h1>Validate Your AI Agent Network</h1>

                <p className="subtitle">
                    Analyze your agent network configuration.
                    <br />
                    Identify errors, missing references and potential issues.
                </p>


                <div className="upload-box">

                    <h2>Upload Your Configuration</h2>

                    <p>
                        Upload your resolved agent network JSON file
                        to begin validation.
                    </p>


                    <input
                        type="file"
                        accept=".json,application/json"
                        onChange={handleFileChange}
                        hidden
                        id="fileInput"
                    />


                    <label
                        htmlFor="fileInput"
                        className="upload-button"
                    >
                        Select Configuration File
                    </label>


                    {selectedFile && (
                        <p className="selected-file">
                            Selected: {selectedFile.name}
                        </p>
                    )}


                    {result && (
                        <p className="success-message">
                            {result}
                        </p>
                    )}


                    {error && (
                        <p className="error-message">
                            {error}
                        </p>
                    )}


                    {/* C1 RESULTS */}

                    {validated && (

                        <div className="error-list">

                            <h3>C1: Network Structure Validation</h3>

                            {structureErrors.length === 0 ? (

                                <p className="success-message">
                                    C1 Passed: Basic network structure is valid.
                                </p>

                            ) : (

                                structureErrors.map((item, index) => (
                                    <p key={index} className="error-message">
                                        {index + 1}. {item}
                                    </p>
                                ))

                            )}

                        </div>

                    )}


                    {/* C2 RESULTS */}

                    {validated && (

                        <div className="error-list">

                            <h3>C2: Agent Definition Validation</h3>

                            {agentErrors.length === 0 ? (

                                <p className="success-message">
                                    C2 Passed: Implemented agent definition checks passed.
                                </p>

                            ) : (

                                agentErrors.map((item, index) => (
                                    <p key={index} className="error-message">
                                        {index + 1}. {item}
                                    </p>
                                ))

                            )}

                        </div>

                    )}


                    {/* C3 RESULTS */}

                    {validated && (

                        <div className="error-list">

                            <h3>C3: Reference Validation</h3>

                            {referenceErrors.length === 0 ? (
    <p className="success-message">
        C3 Passed: No confirmed reference errors found.
    </p>
) : (
    referenceErrors.map((item, index) => (
        <p key={index} className="error-message">
            {index + 1}. {item}
        </p>
    ))
)}

{referenceWarnings.length > 0 && (
    <div className="warning-list">
        <h3>Warnings</h3>

        {referenceWarnings.map((item, index) => (
            <p key={index} className="warning-message">
                {index + 1}. {item}
            </p>
        ))}
    </div>
)}

                        </div>

                    )}

                </div>


                <p className="footer-text">
                    AgentCheck | AI Agent Network Analysis Platform
                </p>

            </main>

        </div>
    );
}


// ==========================================
// RENDER REACT APPLICATION
// ==========================================

const root = ReactDOM.createRoot(
    document.getElementById("root")
);

root.render(<App />);
