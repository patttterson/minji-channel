import { defineConfig } from 'wxt';

// See https://wxt.dev/api/reference/wxt/interfaces/inlineconfig.html
export default defineConfig({
    manifest: {
        name: "MINJI CHANNEL",
        description: "TETRA CHANNEL QoL features & bug fixes. Source Code: https://github.com/patttterson/minji-channel",
        browser_specific_settings: {
            gecko: {
                id: '{bbd0c599-746a-422c-b5a9-9b286ee2968a}',
                data_collection_permissions: { required: ['none'] },
            },
        },
        permissions: ['storage'],
    },
    modules: ['@wxt-dev/auto-icons'],
    srcDir: 'src',
    outDir: 'dist',
    autoIcons: {
        // See AutoIconsOptions API documentation:
        // https://npmx.dev/package-docs/@wxt-dev/auto-icons/v/latest#interface-AutoIconsOptions

        // Use an absolute path to reference an icon outside srcDir.
        baseIconPath: '../public/icon.svg',
        developmentIndicator: false,
    },
});
