export default {
    printWidth: 120,
    tabWidth: 4,
    overrides: [
        {
            files: ["*.json", "*.jsonc", "*.yaml", "*.yml"],
            options: { tabWidth: 2 },
        },
    ],
};
