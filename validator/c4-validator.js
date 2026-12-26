// ==========================================
// AGENTCHECK - C4 TOOL DEFINITION VALIDATOR
// ==========================================

// Types supported by Neuro SAN
const C4_SUPPORTED_TYPES = [
    "string",
    "int",
    "integer",
    "float",
    "number",
    "bool",
    "boolean",
    "array",
    "object"
];

// Main C4 validator
function validateToolDefinitions(data) {
    const findings = [];

    function addFinding(severity, location, message, suggestion) {
        findings.push({
            check: "C4",
            severity,
            location,
            message,
            suggestion
        });
    }

    // Check network object
    if (
        data === null ||
        typeof data !== "object" ||
        Array.isArray(data)
    ) {
        addFinding(
            "error",
            "network",
            "Network must be a JSON object.",
            "Upload a valid network JSON object."
        );
        return findings;
    }

    // Check tools array
    if (!Array.isArray(data.tools)) {
        addFinding(
            "error",
            "tools",
            "Tools must be an array.",
            "Provide a tools array containing agent definitions."
        );
        return findings;
    }

    // Validate each agent/tool
    data.tools.forEach((agent, index) => {
        const base = `tools[${index}]`;

        if (
            agent === null ||
            typeof agent !== "object" ||
            Array.isArray(agent)
        ) {
            addFinding(
                "error",
                base,
                "Agent definition must be an object.",
                "Provide a valid agent object."
            );
            return;
        }

        // Toolbox agents get their function from the toolbox
        if (agent.toolbox !== undefined) {
            return;
        }

        // Check description: function.description OR top-level description
        const functionDescription =
            agent.function &&
            typeof agent.function === "object" &&
            !Array.isArray(agent.function)
                ? agent.function.description
                : undefined;

        const hasFunctionDescription =
            typeof functionDescription === "string" &&
            functionDescription.trim() !== "";

        const hasTopLevelDescription =
            typeof agent.description === "string" &&
            agent.description.trim() !== "";

        if (!hasFunctionDescription && !hasTopLevelDescription) {
            addFinding(
                "error",
                `${base}.description`,
                "Agent description is missing or invalid.",
                "Add a non-empty description inside function or at the agent's top level."
            );
        }

        // Parameters outside function are not used by Neuro SAN
        if (agent.parameters !== undefined) {
            addFinding(
                "warning",
                `${base}.parameters`,
                "Parameters are placed outside the function object.",
                "Move parameters inside the function object."
            );
        }

        // Function is optional if only description is needed
        if (agent.function === undefined) {
            return;
        }

        if (
            agent.function === null ||
            typeof agent.function !== "object" ||
            Array.isArray(agent.function)
        ) {
            addFinding(
                "error",
                `${base}.function`,
                "Function must be an object when provided.",
                "Provide a valid function object."
            );
            return;
        }

        const fn = agent.function;

        // Parameters are optional; null is also allowed
        if (fn.parameters === undefined || fn.parameters === null) {
            return;
        }

        validateSchema(
            fn.parameters,
            `${base}.function.parameters`,
            addFinding
        );
    });

    return findings;
}


// ==========================================
// NEURO SAN PARAMETER SCHEMA VALIDATION
// ==========================================

function validateSchema(schema, path, addFinding) {
    if (
        schema === null ||
        typeof schema !== "object" ||
        Array.isArray(schema)
    ) {
        addFinding(
            "error",
            path,
            "Parameter schema must be an object.",
            "Provide a JSON Schema object using type object and properties."
        );
        return;
    }

    // Neuro SAN supports the object + properties form
    if (schema.type !== "object") {
        addFinding(
            "error",
            `${path}.type`,
            "Parameter schema type must be object.",
            "Set type to object."
        );
        return;
    }

    if (
        schema.properties === undefined ||
        schema.properties === null ||
        typeof schema.properties !== "object" ||
        Array.isArray(schema.properties)
    ) {
        addFinding(
            "error",
            `${path}.properties`,
            "Parameter schema must contain a properties object.",
            "Add properties as an object. It may be empty if no inputs are required."
        );
        return;
    }

    // Validate each property
    Object.entries(schema.properties).forEach(([name, property]) => {
        const propertyPath = `${path}.properties.${name}`;

        if (
            property === null ||
            typeof property !== "object" ||
            Array.isArray(property)
        ) {
            addFinding(
                "error",
                propertyPath,
                "Property definition must be an object.",
                "Define the property using an object with a supported type."
            );
            return;
        }

        if (
            typeof property.type !== "string" ||
            !C4_SUPPORTED_TYPES.includes(property.type)
        ) {
            addFinding(
                "error",
                `${propertyPath}.type`,
                "Missing or unsupported property type.",
                "Use string, int, integer, float, number, bool, boolean, array, or object."
            );
            return;
        }

        // Array properties must define item type
        if (property.type === "array") {
            if (
                property.items === undefined ||
                property.items === null ||
                typeof property.items !== "object" ||
                Array.isArray(property.items)
            ) {
                addFinding(
                    "error",
                    `${propertyPath}.items`,
                    "Array property is missing a valid items definition.",
                    "Add an items object describing the array element type."
                );
            } else {
                validatePropertyItems(
                    property.items,
                    `${propertyPath}.items`,
                    addFinding
                );
            }
        }

        // Nested object properties
        if (property.type === "object") {
            if (
                property.properties === undefined ||
                property.properties === null ||
                typeof property.properties !== "object" ||
                Array.isArray(property.properties)
            ) {
                addFinding(
                    "error",
                    `${propertyPath}.properties`,
                    "Nested object property must contain a properties object.",
                    "Define the nested object's properties."
                );
            } else {
                Object.entries(property.properties).forEach(
                    ([nestedName, nestedProperty]) => {
                        validateNestedProperty(
                            nestedProperty,
                            `${propertyPath}.properties.${nestedName}`,
                            addFinding
                        );
                    }
                );
            }
        }
    });

    // Validate required list
    if (schema.required !== undefined) {
        if (!Array.isArray(schema.required)) {
            addFinding(
                "error",
                `${path}.required`,
                "Required must be an array.",
                "Provide an array of property names."
            );
        } else {
            schema.required.forEach((name, index) => {
                if (
                    typeof name !== "string" ||
                    name.trim() === ""
                ) {
                    addFinding(
                        "error",
                        `${path}.required[${index}]`,
                        "Required entries must be non-empty strings.",
                        "Provide a valid property name."
                    );
                } else if (
                    !Object.prototype.hasOwnProperty.call(
                        schema.properties,
                        name
                    )
                ) {
                    addFinding(
                        "error",
                        `${path}.required[${index}]`,
                        `Required property '${name}' is not declared.`,
                        "Declare the property or remove its name from required."
                    );
                }
            });
        }
    }
}


// Validate array item and nested property types
function validatePropertyItems(items, path, addFinding) {
    if (
        typeof items.type !== "string" ||
        !C4_SUPPORTED_TYPES.includes(items.type)
    ) {
        addFinding(
            "error",
            `${path}.type`,
            "Array item type is missing or unsupported.",
            "Provide a supported type for array elements."
        );
        return;
    }

    if (items.type === "array" && items.items === undefined) {
        addFinding(
            "error",
            `${path}.items`,
            "Nested array is missing its items definition.",
            "Define the type of nested array elements."
        );
    }

    if (items.type === "object" && items.properties === undefined) {
        addFinding(
            "error",
            `${path}.properties`,
            "Array object items must define properties.",
            "Add a properties object for the array elements."
        );
    }
}

function validateNestedProperty(property, path, addFinding) {
    if (
        property === null ||
        typeof property !== "object" ||
        Array.isArray(property)
    ) {
        addFinding(
            "error",
            path,
            "Nested property definition must be an object.",
            "Provide a valid nested property definition."
        );
        return;
    }

    if (
        typeof property.type !== "string" ||
        !C4_SUPPORTED_TYPES.includes(property.type)
    ) {
        addFinding(
            "error",
            `${path}.type`,
            "Nested property type is missing or unsupported.",
            "Use a supported Neuro SAN property type."
        );
    }
}


// Export for testing and integration
if (typeof module !== "undefined" && module.exports) {
    module.exports = {
        validateToolDefinitions
    };
}
