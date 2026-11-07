const { merge } = require('webpack-merge')
const commonConfiguration = require('./webpack.common.js')
const { CleanWebpackPlugin } = require('clean-webpack-plugin')

module.exports = merge(
    commonConfiguration,
    {
        mode: 'production',
        // Don't publish source maps with the production build
        devtool: false,
        plugins:
        [
            new CleanWebpackPlugin()
        ]
    }
)
