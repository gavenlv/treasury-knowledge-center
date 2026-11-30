{{- define "treasury-app.fullname" -}}
{{- printf "%s-%s" .Release.Name .Values.global.env | trunc 63 | trimSuffix "-" -}}
{{- end -}}

{{- define "treasury-app.labels" -}}
app.kubernetes.io/name: treasury-app
app.kubernetes.io/instance: {{ .Release.Name }}
app.kubernetes.io/version: {{ .Chart.AppVersion | quote }}
env: {{ .Values.global.env }}
{{- end -}}
