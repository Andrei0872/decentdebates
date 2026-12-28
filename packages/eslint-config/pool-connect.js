const MESSAGE =
  "Use pool.query() for one statement or withTransaction() from @decentdebates/db for several: both always return the connection.";

export function restrictPoolConnect(allowedFiles = []) {
  return [
    {
      rules: {
        "no-restricted-syntax": [
          "error",
          {
            selector:
              "CallExpression[callee.property.name='connect'][callee.object.property.name=/pool$/i]",
            message: MESSAGE,
          },
          {
            selector:
              "CallExpression[callee.property.name='connect'][callee.object.name=/pool$/i]",
            message: MESSAGE,
          },
        ],
      },
    },
    {
      files: allowedFiles,
      rules: { "no-restricted-syntax": "off" },
    },
  ];
}
