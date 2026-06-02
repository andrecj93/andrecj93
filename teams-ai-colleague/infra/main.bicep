// ─────────────────────────────────────────────────────────────────────────
// Teams AI Colleague — core Azure resources (Phase 1 + ② voice).
// Provisions the managed building blocks. Bot registration, Graph permissions,
// and admin consent are tenant-level steps done outside Bicep (see BUILD-PLAN).
// ─────────────────────────────────────────────────────────────────────────

@description('Short name prefix for resources, e.g. "colleague".')
param namePrefix string = 'colleague'

@description('Azure region. Must support Azure AI Voice Live.')
param location string = resourceGroup().location

var suffix = uniqueString(resourceGroup().id)

// --- Storage: transcripts, CDRs, audit ---
resource storage 'Microsoft.Storage/storageAccounts@2023-05-01' = {
  name: toLower('${namePrefix}st${suffix}')
  location: location
  sku: { name: 'Standard_LRS' }
  kind: 'StorageV2'
  properties: {
    minimumTlsVersion: 'TLS1_2'
    allowBlobPublicAccess: false
  }
}

// --- Azure Communication Services: telephony / outbound escalation ---
resource acs 'Microsoft.Communication/communicationServices@2023-04-01' = {
  name: '${namePrefix}-acs-${suffix}'
  location: 'global'
  properties: {
    dataLocation: 'United States'
  }
}

// --- Azure AI Search: company knowledge for the agent's RAG ---
resource search 'Microsoft.Search/searchServices@2024-03-01-preview' = {
  name: '${namePrefix}-search-${suffix}'
  location: location
  sku: { name: 'basic' }
  properties: {
    replicaCount: 1
    partitionCount: 1
    semanticSearch: 'standard'
  }
}

// --- Microsoft Foundry / AI Services account: hosts the agent + Voice Live ---
// Voice Live is fully managed; no audio model deployment required.
resource aiServices 'Microsoft.CognitiveServices/accounts@2024-10-01' = {
  name: '${namePrefix}-ai-${suffix}'
  location: location
  kind: 'AIServices'
  sku: { name: 'S0' }
  properties: {
    customSubDomainName: '${namePrefix}-ai-${suffix}'
    publicNetworkAccess: 'Enabled'
  }
  identity: { type: 'SystemAssigned' }
}

output storageAccountName string = storage.name
output acsName string = acs.name
output searchEndpoint string = 'https://${search.name}.search.windows.net'
output aiServicesEndpoint string = aiServices.properties.endpoint
output nextSteps string = 'Create the Foundry agent + attach AI Search knowledge, then register the Teams bot. See docs/BUILD-PLAN.md.'
