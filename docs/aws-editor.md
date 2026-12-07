# Editor aislado en AWS (S3 + CloudFront)

El editor completo (`dist/editor/`) se publica en su propio origen de CloudFront, separado de la
portada con AdSense de GitHub Pages, para que las claves BYOK sigan aisladas.

## Infraestructura (una vez)
1. En la consola de AWS → CloudFormation → *Create stack* → subir `infra/aws-editor.yml`.
   - `CreateOidcProvider`: `false` si la cuenta ya tiene el proveedor OIDC de GitHub.
2. Copiar las salidas del stack a **GitHub → Settings → Secrets and variables → Actions → Variables**:
   - `AWS_DEPLOY_ROLE_ARN` ← `DeployRoleArn`
   - `AWS_EDITOR_BUCKET` ← `BucketName`
   - `AWS_EDITOR_DISTRIBUTION_ID` ← `DistributionId`
   - `AWS_REGION` ← región del stack (p. ej. `us-east-1`)

No hacen falta claves de AWS: GitHub Actions asume el rol por OIDC y el rol solo acepta
`main` de este repositorio. Sus permisos se limitan a escribir en el bucket e invalidar la distribución.

## Despliegue
Cada push a `main` ejecuta el job `editor-aws` de `.github/workflows/deploy.yml`: tests, build,
`aws s3 sync dist/editor` (HTML sin caché, resto 5 min) e invalidación de CloudFront.
El job se omite mientras `AWS_DEPLOY_ROLE_ARN` no esté definido.

URL del editor: salida `EditorUrl` del stack.
