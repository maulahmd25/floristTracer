package chaincode_test

import (
	"encoding/json"
	"fmt"
	"testing"
	"time"

	"github.com/hyperledger/fabric-chaincode-go/v2/shim"
	"github.com/hyperledger/fabric-contract-api-go/v2/contractapi"
	"github.com/hyperledger/fabric-protos-go-apiv2/ledger/queryresult"
	"github.com/hyperledger/fabric-samples/asset-transfer-basic/chaincode-go/chaincode"
	"github.com/hyperledger/fabric-samples/asset-transfer-basic/chaincode-go/chaincode/mocks"
	"github.com/stretchr/testify/require"
	"google.golang.org/protobuf/types/known/timestamppb"
)

//go:generate counterfeiter -o mocks/transaction.go -fake-name TransactionContext . transactionContext
type transactionContext interface {
	contractapi.TransactionContextInterface
}

//go:generate counterfeiter -o mocks/chaincodestub.go -fake-name ChaincodeStub . chaincodeStub
type chaincodeStub interface {
	shim.ChaincodeStubInterface
}

//go:generate counterfeiter -o mocks/statequeryiterator.go -fake-name StateQueryIterator . stateQueryIterator
type stateQueryIterator interface {
	shim.StateQueryIteratorInterface
}

type historyQueryIterator struct {
	entries []*queryresult.KeyModification
	index   int
}

func (i *historyQueryIterator) HasNext() bool {
	return i.index < len(i.entries)
}

func (i *historyQueryIterator) Next() (*queryresult.KeyModification, error) {
	entry := i.entries[i.index]
	i.index++
	return entry, nil
}

func (i *historyQueryIterator) Close() error {
	return nil
}

func TestCreateAsset(t *testing.T) {
	chaincodeStub := &mocks.ChaincodeStub{}
	transactionContext := &mocks.TransactionContext{}
	transactionContext.GetStubReturns(chaincodeStub)

	assetTransfer := chaincode.SmartContract{}
	err := assetTransfer.CreateAsset(transactionContext, "", "", "", "", "", "")
	require.EqualError(t, err, "id, flowerType, floristID, currentLocation, and holder are required")

	chaincodeStub.GetStateReturns([]byte(`{"ID":"BOUQUET001"}`), nil)
	err = assetTransfer.CreateAsset(transactionContext, "BOUQUET001", "Rose", "FLORIST-01", "Farm", "Collector", "Harvested")
	require.EqualError(t, err, "the flower bouquet BOUQUET001 already exists")
}

func TestReadAndTransferAsset(t *testing.T) {
	chaincodeStub := &mocks.ChaincodeStub{}
	transactionContext := &mocks.TransactionContext{}
	transactionContext.GetStubReturns(chaincodeStub)

	expectedAsset := &chaincode.FlowerBouquet{
		ID:              "BOUQUET001",
		FlowerType:      "Rose",
		FloristID:       "FLORIST-01",
		CurrentLocation: "Flower Farm A",
		Holder:          "Collector Unit",
		Status:          "Harvested",
	}
	bytes, err := json.Marshal(expectedAsset)
	require.NoError(t, err)

	chaincodeStub.GetStateReturns(bytes, nil)
	assetTransfer := chaincode.SmartContract{}
	asset, err := assetTransfer.ReadAsset(transactionContext, "BOUQUET001")
	require.NoError(t, err)
	require.Equal(t, expectedAsset, asset)

	chaincodeStub.GetStateReturns(nil, fmt.Errorf("unable to retrieve asset"))
	_, err = assetTransfer.ReadAsset(transactionContext, "BOUQUET001")
	require.EqualError(t, err, "failed to read from world state: unable to retrieve asset")

	chaincodeStub.GetStateReturns(bytes, nil)
	err = assetTransfer.TransferAsset(transactionContext, "BOUQUET001", "Distribution Hub", "Logistics Partner", "In-Transit")
	require.NoError(t, err)
}

func TestGetAssetHistoryAndGetAllAssets(t *testing.T) {
	asset := &chaincode.FlowerBouquet{ID: "BOUQUET001", FlowerType: "Rose", FloristID: "FLORIST-01", CurrentLocation: "Farm", Holder: "Collector", Status: "Harvested"}
	bytes, err := json.Marshal(asset)
	require.NoError(t, err)

	listIterator := &mocks.StateQueryIterator{}
	listIterator.HasNextReturnsOnCall(0, true)
	listIterator.HasNextReturnsOnCall(1, false)
	listIterator.NextReturns(&queryresult.KV{Value: bytes}, nil)

	historyIterator := &historyQueryIterator{
		entries: []*queryresult.KeyModification{{
			TxId:      "tx1",
			Value:     bytes,
			Timestamp: timestamppb.New(time.Unix(time.Now().Unix(), 0).UTC()),
		}},
	}

	chaincodeStub := &mocks.ChaincodeStub{}
	transactionContext := &mocks.TransactionContext{}
	transactionContext.GetStubReturns(chaincodeStub)

	chaincodeStub.GetStateByRangeReturns(listIterator, nil)
	assetTransfer := &chaincode.SmartContract{}
	bouquets, err := assetTransfer.GetAllAssets(transactionContext)
	require.NoError(t, err)
	require.Equal(t, []*chaincode.FlowerBouquet{asset}, bouquets)

	chaincodeStub.GetHistoryForKeyReturns(historyIterator, nil)
	history, err := assetTransfer.GetAssetHistory(transactionContext, "BOUQUET001")
	require.NoError(t, err)
	require.Len(t, history, 1)
	require.Equal(t, "BOUQUET001", history[0].Record.ID)

	chaincodeStub.GetHistoryForKeyReturns(nil, fmt.Errorf("failed retrieving history"))
	history, err = assetTransfer.GetAssetHistory(transactionContext, "BOUQUET001")
	require.EqualError(t, err, "failed retrieving history")
	require.Nil(t, history)
}
