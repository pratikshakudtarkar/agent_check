/* ==========================================
   AGENTCHECK - C5 CROSS-FILE VALIDATOR
========================================== */

function validateCrossFileConsistency(network, manifest, links) {
    const findings = [];

    function addFinding(severity, location, message, suggestion) {
        findings.push({
            check: "C5",
            severity,
            location,
            message,
            suggestion
        });
    }

    // Check that all three files are JSON objects
    const files = [
        ["network", network],
        ["manifest", manifest],
        ["links", links]
    ];

    for (const [name, data] of files) {
        if (
            data === null ||
            typeof data !== "object" ||
            Array.isArray(data)
        ) {
            addFinding(
                "error",
                name,
                `${name} must be a JSON object.`,
                `Upload a valid ${name} JSON object.`
            );
        }
    }

    if (findings.length > 0) {
        return findings;
    }

    // Check network tools
    if (!Array.isArray(network.tools)) {
        addFinding(
            "error",
            "network.tools",
            "Network tools must be an array.",
            "Provide a tools array in the network file."
        );
    }

    // Check manifest networks
    if (!Array.isArray(manifest.networks)) {
        addFinding(
            "error",
            "manifest.networks",
            "Manifest networks must be an array.",
            "Provide a networks array in agent-manifest.json."
        );
    }

    // Check links networks
    if (
        links.networks === null ||
        typeof links.networks !== "object" ||
        Array.isArray(links.networks)
    ) {
        addFinding(
            "error",
            "links.networks",
            "Links must contain a networks object.",
            "Add a networks object to links.json."
        );
    }

    if (findings.length > 0) {
        return findings;
    }

    // Collect tool names from network
    const toolNames = new Set();

    network.tools.forEach((tool, index) => {
        if (
            tool &&
            typeof tool === "object" &&
            typeof tool.name === "string"
        ) {
            toolNames.add(tool.name);
        } else {
            addFinding(
                "warning",
                `network.tools[${index}]`,
                "Tool name could not be checked.",
                "Make sure every tool has a valid name."
            );
        }
    });

    // Check each manifest network
    manifest.networks.forEach((entry, index) => {
        const base = `manifest.networks[${index}]`;

        if (
            entry === null ||
            typeof entry !== "object" ||
            Array.isArray(entry)
        ) {
            addFinding(
                "error",
                base,
                "Manifest network entry must be an object.",
                "Provide a valid network entry."
            );
            return;
        }

        const networkName = entry.name;
        const frontMan = entry.front_man;

        if (
            typeof networkName !== "string" ||
            networkName.trim() === ""
        ) {
            addFinding(
                "error",
                `${base}.name`,
                "Network name is missing.",
                "Add the network name."
            );
            return;
        }

        // Compare manifest network with links.json
        if (
            !Object.prototype.hasOwnProperty.call(
                links.networks,
                networkName
            )
        ) {
            addFinding(
                "error",
                `links.networks.${networkName}`,
                `Network '${networkName}' is missing from links.json.`,
                "Add this network name to the links networks object."
            );
        }

        // Check front-man against actual network tools
        if (
            typeof frontMan !== "string" ||
            frontMan.trim() === ""
        ) {
            addFinding(
                "error",
                `${base}.front_man`,
                "Front-man name is missing.",
                "Specify the front-man agent name."
            );
        } else if (!toolNames.has(frontMan)) {
            addFinding(
                "error",
                `${base}.front_man`,
                `Front-man '${frontMan}' does not exist in network tools.`,
                "Make sure front_man matches a tool name in the network file."
            );
        }

        // Check HOCON/network file reference
        if (
            typeof entry.hocon !== "string" ||
            entry.hocon.trim() === ""
        ) {
            addFinding(
                "warning",
                `${base}.hocon`,
                "Network file reference is missing.",
                "Provide the relative path to the network JSON file."
            );
        }
    });

    // Check linking exports
    if (
        manifest.linking !== undefined &&
        manifest.linking !== null
    ) {
        if (
            typeof manifest.linking !== "object" ||
            Array.isArray(manifest.linking)
        ) {
            addFinding(
                "error",
                "manifest.linking",
                "Linking configuration must be an object.",
                "Provide a valid linking object."
            );
        } else if (
            manifest.linking.exports !== undefined &&
            !Array.isArray(manifest.linking.exports)
        ) {
            addFinding(
                "error",
                "manifest.linking.exports",
                "Linking exports must be an array.",
                "Provide exports as an array."
            );
        } else if (Array.isArray(manifest.linking.exports)) {
            manifest.linking.exports.forEach((item, index) => {
                const base = `manifest.linking.exports[${index}]`;

                if (
                    item === null ||
                    typeof item !== "object" ||
                    Array.isArray(item)
                ) {
                    addFinding(
                        "error",
                        base,
                        "Export entry must be an object.",
                        "Provide a valid export object."
                    );
                    return;
                }

                const manifestNetwork = manifest.networks.find(
                    entry => entry && entry.name === item.network
                );

                if (!manifestNetwork) {
                    addFinding(
                        "error",
                        `${base}.network`,
                        `Export references unknown network '${item.network}'.`,
                        "Use a network name declared in manifest.networks."
                    );
                    return;
                }

                if (
                    item.front_man !== undefined &&
                    item.front_man !== manifestNetwork.front_man
                ) {
                    addFinding(
                        "error",
                        `${base}.front_man`,
                        "Export front-man does not match the manifest network front-man.",
                        "Use the same front_man value in both locations."
                    );
                }

                if (
                    item.aliases !== undefined &&
                    !Array.isArray(item.aliases)
                ) {
                    addFinding(
                        "error",
                        `${base}.aliases`,
                        "Export aliases must be an array.",
                        "Provide aliases as an array of names."
                    );
                } else if (Array.isArray(item.aliases)) {
                    if (
                        !item.aliases.includes(item.network)
                    ) {
                        addFinding(
                            "warning",
                            `${base}.aliases`,
                            "Network name is not included in its export aliases.",
                            "Consider including the network name in aliases."
                        );
                    }

                    if (
                        item.front_man &&
                        !item.aliases.includes(item.front_man)
                    ) {
                        addFinding(
                            "warning",
                            `${base}.aliases`,
                            "Front-man name is not included in export aliases.",
                            "Consider including the front-man name in aliases."
                        );
                    }
                }
            });
        }
    }

    // Check optional agent_mcp metadata
    if (
        manifest.agent_mcp &&
        typeof manifest.agent_mcp === "object"
    ) {
        const mcp = manifest.agent_mcp;

        if (
            mcp.network !== undefined &&
            !manifest.networks.some(
                entry => entry && entry.name === mcp.network
            )
        ) {
            addFinding(
                "error",
                "manifest.agent_mcp.network",
                "MCP network name does not match any manifest network.",
                "Use a declared manifest network name."
            );
        }

        if (
            mcp.front_man !== undefined &&
            !manifest.networks.some(
                entry => entry &&
                    entry.front_man === mcp.front_man
            )
        ) {
            addFinding(
                "error",
                "manifest.agent_mcp.front_man",
                "MCP front-man does not match any manifest front-man.",
                "Use a declared front-man name."
            );
        }
    }

    return findings;
}


// Export for Node.js testing and later integration
if (typeof module !== "undefined" && module.exports) {
    module.exports = {
        validateCrossFileConsistency
    };
}
